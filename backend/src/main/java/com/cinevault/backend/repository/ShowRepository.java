package com.cinevault.backend.repository;

import com.cinevault.backend.entity.Enums.ShowStatus;
import com.cinevault.backend.entity.Show;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ShowRepository extends JpaRepository<Show, Long> {

    @Query("""
        SELECT s FROM Show s
        JOIN FETCH s.movie m
        JOIN FETCH s.screen sc
        JOIN FETCH sc.theater t
        JOIN FETCH t.city c
        WHERE m.id = :movieId
          AND s.status <> :cancelled
          AND (:cityId IS NULL OR c.id = :cityId)
          AND (:startOfDay IS NULL OR s.startTime >= :startOfDay)
          AND (:endOfDay IS NULL OR s.startTime < :endOfDay)
        ORDER BY s.startTime ASC
        """)
    List<Show> findMovieShows(
        @Param("movieId") Long movieId,
        @Param("cityId") Long cityId,
        @Param("startOfDay") LocalDateTime startOfDay,
        @Param("endOfDay") LocalDateTime endOfDay,
        @Param("cancelled") ShowStatus cancelled
    );

    @Query("""
        SELECT DISTINCT s.movie.id FROM Show s
        WHERE s.screen.theater.city.id = :cityId
          AND s.status <> :cancelled
        """)
    List<Long> findActiveMovieIdsByCityId(
        @Param("cityId") Long cityId,
        @Param("cancelled") ShowStatus cancelled
    );

    @Query("""
        SELECT s FROM Show s
        JOIN FETCH s.movie
        JOIN FETCH s.screen sc
        JOIN FETCH sc.theater t
        JOIN FETCH t.city
        ORDER BY s.startTime DESC
        """)
    List<Show> findAllEnrichedOrderByStartTimeDesc();
}
