package com.interviewai.challenge;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.Optional;

public interface ChallengeRepository extends JpaRepository<DailyChallenge, Long> {
    Optional<DailyChallenge> findByDate(LocalDate date);
}