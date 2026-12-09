package com.sundarbanriverview.booking;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

/** Tour packages and their price per person in rupees. Keep in sync with booking.js. */
public final class Packages {
    private Packages() {}

    public static final Map<String, Integer> PRICE_PER_PERSON;
    static {
        Map<String, Integer> m = new LinkedHashMap<>();
        m.put("Mangrove Budget Escape", 2499);
        m.put("Village Homestay Trail", 2999);
        m.put("Wildlife Spotter Saver", 3999);
        m.put("Mangrove Eco Explorer", 5499);
        m.put("Watchtower Trail Saver", 5799);
        m.put("Tiger & Village", 6999);
        m.put("Family Wild Weekend", 7999);
        m.put("Royal Tide Houseboat", 14999);
        m.put("Wild Luxury Retreat", 19999);
        PRICE_PER_PERSON = Collections.unmodifiableMap(m);
    }

    public static boolean exists(String name) {
        return name != null && PRICE_PER_PERSON.containsKey(name);
    }
}
