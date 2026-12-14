package com.cinevault.backend.repository;

import com.cinevault.backend.entity.Enums.SeatStatus;
import com.cinevault.backend.entity.ShowSeat;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ShowSeatRepository extends JpaRepository<ShowSeat, Long> {

    @Query("""
        SELECT ss FROM ShowSeat ss
        JOIN FETCH ss.seat s
        WHERE ss.show.id = :showId
        ORDER BY s.rowLabel ASC, s.seatNumber ASC
        """)
    List<ShowSeat> findByShowIdWithSeat(@Param("showId") Long showId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT ss FROM ShowSeat ss
        JOIN FETCH ss.seat s
        WHERE ss.show.id = :showId AND ss.id IN :ids
        ORDER BY ss.id ASC
        """)
    List<ShowSeat> findForUpdateByShowIdAndIds(
        @Param("showId") Long showId,
        @Param("ids") List<Long> ids
    );

    @Query("""
        SELECT ss FROM ShowSeat ss
        LEFT JOIN FETCH ss.booking
        WHERE ss.status = :status AND ss.lockExpiresAt IS NOT NULL AND ss.lockExpiresAt <= :now
        """)
    List<ShowSeat> findExpiredLocks(
        @Param("status") SeatStatus status,
        @Param("now") Instant now
    );

    @Query("""
        SELECT ss FROM ShowSeat ss
        JOIN FETCH ss.seat s
        WHERE ss.booking.id = :bookingId
        ORDER BY s.rowLabel ASC, s.seatNumber ASC
        """)
    List<ShowSeat> findByBookingIdWithSeat(@Param("bookingId") Long bookingId);

    long countByShowIdAndStatus(Long showId, SeatStatus status);
    long countByShowId(Long showId);
}
