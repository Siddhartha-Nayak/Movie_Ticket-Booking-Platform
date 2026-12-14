package com.cinevault.backend.entity;

public final class Enums {
    private Enums() {}

    public enum Role {
        CUSTOMER,
        ADMIN
    }

    public enum SeatTier {
        REGULAR,
        PREMIUM,
        VIP
    }

    public enum ShowStatus {
        SCHEDULED,
        CANCELLED
    }

    public enum SeatStatus {
        AVAILABLE,
        LOCKED,
        BOOKED
    }

    public enum BookingStatus {
        PENDING,
        CONFIRMED,
        CANCELLED,
        EXPIRED
    }

    public enum PaymentStatus {
        SUCCESS,
        FAILED
    }
}
