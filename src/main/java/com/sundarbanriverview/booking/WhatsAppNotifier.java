package com.sundarbanriverview.booking;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * Sends each booking to the owner's WhatsApp using Meta's WhatsApp Cloud API.
 *
 * Settings come from environment variables (or JVM -D system properties with the same name),
 * never from code:
 *   WHATSAPP_TOKEN            permanent access token from Meta (keep secret)
 *   WHATSAPP_PHONE_NUMBER_ID  "Phone number ID" of your WhatsApp Business sender number
 *   WHATSAPP_NOTIFY_TO        your own WhatsApp number that receives bookings, digits only, e.g. 919800000000
 *   WHATSAPP_TEMPLATE         approved template name (default: new_booking_alert)
 *   WHATSAPP_TEMPLATE_LANG    template language code (default: en)
 *   WHATSAPP_API_VERSION      Graph API version (default: v21.0)
 *
 * If any of the first three is missing, sending is skipped and the booking is only written to the server log.
 */
public final class WhatsAppNotifier {

    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("d MMM yyyy", Locale.ENGLISH);

    private final String token = setting("WHATSAPP_TOKEN", "");
    private final String phoneNumberId = setting("WHATSAPP_PHONE_NUMBER_ID", "");
    private final String notifyTo = setting("WHATSAPP_NOTIFY_TO", "").replaceAll("[^0-9]", "");
    private final String template = setting("WHATSAPP_TEMPLATE", "new_booking_alert");
    private final String templateLang = setting("WHATSAPP_TEMPLATE_LANG", "en");
    private final String apiVersion = setting("WHATSAPP_API_VERSION", "v21.0");

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();

    public boolean isConfigured() {
        return !token.isEmpty() && !phoneNumberId.isEmpty() && !notifyTo.isEmpty();
    }

    /** Result of a send attempt. */
    public static final class Result {
        public final boolean sent;
        public final String detail;
        Result(boolean sent, String detail) { this.sent = sent; this.detail = detail; }
    }

    public Result send(Booking b) {
        if (!isConfigured()) return new Result(false, "WhatsApp not configured");

        // Template body must have exactly these 9 variables, in this order (see README).
        String[] params = {
                b.reference,
                b.packageName,
                DATE.format(b.travelDate),
                String.valueOf(b.guests),
                b.name,
                b.phone,
                b.email,
                b.estimatedTotalText(),
                b.notes.isEmpty() ? "None" : b.notes
        };
        StringBuilder p = new StringBuilder();
        for (int i = 0; i < params.length; i++) {
            if (i > 0) p.append(',');
            p.append("{\"type\":\"text\",\"text\":").append(Json.str(templateSafe(params[i]))).append('}');
        }
        String body = "{\"messaging_product\":\"whatsapp\",\"to\":" + Json.str(notifyTo)
                + ",\"type\":\"template\",\"template\":{\"name\":" + Json.str(template)
                + ",\"language\":{\"code\":" + Json.str(templateLang) + "}"
                + ",\"components\":[{\"type\":\"body\",\"parameters\":[" + p + "]}]}}";

        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create("https://graph.facebook.com/" + apiVersion + "/" + phoneNumberId + "/messages"))
                .timeout(Duration.ofSeconds(12))
                .header("Authorization", "Bearer " + token)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body))
                .build();
        try {
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            boolean ok = res.statusCode() / 100 == 2;
            return new Result(ok, "HTTP " + res.statusCode() + " " + res.body());
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            return new Result(false, e.getClass().getSimpleName() + ": " + e.getMessage());
        }
    }

    /** WhatsApp template values can't be empty or contain new lines, tabs or more than 4 spaces in a row. */
    private static String templateSafe(String s) {
        String t = s == null ? "" : s.replaceAll("[\\r\\n\\t]+", " ").replaceAll(" {2,}", " ").trim();
        if (t.isEmpty()) t = "-";
        return t.length() > 500 ? t.substring(0, 500) : t;
    }

    private static String setting(String key, String def) {
        String v = System.getProperty(key);
        if (v == null || v.isBlank()) v = System.getenv(key);
        return v == null || v.isBlank() ? def : v.trim();
    }
}
