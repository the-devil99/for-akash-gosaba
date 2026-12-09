package com.sundarbanriverview.booking;

import java.text.NumberFormat;
import java.time.LocalDate;
import java.util.Locale;

/** One booking request sent from booking.html. Not stored anywhere; it is forwarded to WhatsApp. */
public final class Booking {
    public final String reference;
    public final String name;
    public final String email;
    public final String phone;
    public final String packageName;
    public final LocalDate travelDate;
    public final int guests;
    public final String notes;

    public Booking(String reference, String name, String email, String phone,
                   String packageName, LocalDate travelDate, int guests, String notes) {
        this.reference = reference;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.packageName = packageName;
        this.travelDate = travelDate;
        this.guests = guests;
        this.notes = notes;
    }

    public int estimatedTotal() {
        return Packages.PRICE_PER_PERSON.get(packageName) * guests;
    }

    public String estimatedTotalText() {
        return "Rs " + NumberFormat.getIntegerInstance(new Locale("en", "IN")).format(estimatedTotal());
    }

    /** Readable one-line summary, used for the server log backup. */
    public String summary() {
        return reference + " | " + packageName + " | " + travelDate + " | " + guests + " guest(s) | "
                + name + " | " + phone + " | " + email + " | " + estimatedTotalText()
                + (notes.isEmpty() ? "" : " | Notes: " + notes);
    }
}
