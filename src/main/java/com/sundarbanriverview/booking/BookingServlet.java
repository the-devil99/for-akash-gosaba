package com.sundarbanriverview.booking;

import java.io.IOException;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

/**
 * POST /api/bookings
 * Receives the booking form, checks every field, forwards the booking to WhatsApp
 * and answers with JSON: {"ok":"true","reference":"SRV-261209-K7QM","whatsapp":"sent|not_sent"}.
 * No database: the only copies are the WhatsApp message and a line in Tomcat's log (backup).
 */
@WebServlet(urlPatterns = "/api/bookings")
public class BookingServlet extends HttpServlet {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$");
    private static final Pattern PHONE = Pattern.compile("^[0-9+\\s-]{10,16}$");
    private static final String REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int MAX_PER_WINDOW = 5;            // bookings per visitor
    private static final long WINDOW_MS = 10 * 60 * 1000L;  // ...every 10 minutes

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Deque<Long>> recent = new ConcurrentHashMap<>();
    private WhatsAppNotifier whatsApp;

    @Override
    public void init() {
        whatsApp = new WhatsAppNotifier();
        log(whatsApp.isConfigured()
                ? "Booking API ready. New bookings will be sent to WhatsApp."
                : "Booking API ready. WhatsApp is NOT configured; bookings will only be written to this log.");
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse res) throws IOException {
        req.setCharacterEncoding("UTF-8");

        // Spam trap: the hidden "website" field is always empty for real visitors
        if (!param(req, "website").isEmpty()) {
            reply(res, 200, ok("SRV-000000-0000", "not_sent"));
            return;
        }
        if (tooMany(req.getRemoteAddr())) {
            reply(res, 429, message("Too many booking requests. Please wait a few minutes or WhatsApp us."));
            return;
        }

        String name = param(req, "name");
        String email = param(req, "email");
        String phone = param(req, "phone");
        String pkg = param(req, "package");
        String dateText = param(req, "travelDate");
        String guestsText = param(req, "guests");
        String notes = param(req, "notes");

        Map<String, String> errors = new LinkedHashMap<>();
        if (name.length() < 2 || name.length() > 80) errors.put("name", "Please enter your full name.");
        if (email.length() > 120 || !EMAIL.matcher(email).matches()) errors.put("email", "Please enter a valid email address.");
        if (!PHONE.matcher(phone).matches()) errors.put("phone", "Please enter a valid phone number.");
        if (!Packages.exists(pkg)) errors.put("package", "Please choose a package.");

        LocalDate today = LocalDate.now(INDIA);
        LocalDate date = null;
        try {
            date = LocalDate.parse(dateText, DateTimeFormatter.ISO_LOCAL_DATE);
            if (!date.isAfter(today) || date.isAfter(today.plusYears(2)))
                errors.put("travelDate", "Please pick a travel date between tomorrow and the next 2 years.");
        } catch (DateTimeParseException e) {
            errors.put("travelDate", "Please pick a travel date.");
        }

        int guests = 0;
        try { guests = Integer.parseInt(guestsText); } catch (NumberFormatException ignored) { }
        if (guests < 1 || guests > 20) errors.put("guests", "Guests must be between 1 and 20.");
        if (notes.length() > 500) errors.put("notes", "Special requests can be up to 500 characters.");

        if (!errors.isEmpty()) {
            reply(res, 400, "{\"ok\":false,\"errors\":" + Json.obj(errors) + "}");
            return;
        }

        Booking booking = new Booking(newReference(today), name, email, phone, pkg, date, guests, notes);

        // Backup copy in Tomcat's log (logs/localhost.<date>.log), in case WhatsApp is down
        log("NEW BOOKING " + booking.summary());

        WhatsAppNotifier.Result sent = whatsApp.send(booking);
        if (!sent.sent) log("WhatsApp forward failed for " + booking.reference + ": " + sent.detail);

        reply(res, 200, ok(booking.reference, sent.sent ? "sent" : "not_sent"));
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse res) throws IOException {
        reply(res, 405, message("Use the booking form at booking.html."));
    }

    // ---------- helpers ----------

    private static String param(HttpServletRequest req, String key) {
        String v = req.getParameter(key);
        return v == null ? "" : v.trim();
    }

    private String newReference(LocalDate today) {
        StringBuilder b = new StringBuilder("SRV-").append(today.format(DateTimeFormatter.ofPattern("yyMMdd"))).append('-');
        for (int i = 0; i < 4; i++) b.append(REF_CHARS.charAt(random.nextInt(REF_CHARS.length())));
        return b.toString();
    }

    private boolean tooMany(String ip) {
        long now = System.currentTimeMillis();
        if (recent.size() > 10_000) recent.clear(); // keep memory bounded
        Deque<Long> times = recent.computeIfAbsent(ip, k -> new ArrayDeque<>());
        synchronized (times) {
            while (!times.isEmpty() && now - times.peekFirst() > WINDOW_MS) times.pollFirst();
            if (times.size() >= MAX_PER_WINDOW) return true;
            times.addLast(now);
            return false;
        }
    }

    private static String ok(String reference, String whatsapp) {
        return "{\"ok\":true,\"reference\":" + Json.str(reference) + ",\"whatsapp\":" + Json.str(whatsapp) + "}";
    }

    private static String message(String text) {
        return "{\"ok\":false,\"message\":" + Json.str(text) + "}";
    }

    private static void reply(HttpServletResponse res, int status, String json) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json");
        res.setCharacterEncoding("UTF-8");
        res.setHeader("Cache-Control", "no-store");
        res.getWriter().write(json);
    }
}
