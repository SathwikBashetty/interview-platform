package com.interviewai.challenge;

import com.interviewai.user.User;
import com.interviewai.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/challenge")
@RequiredArgsConstructor
public class ChallengeController {

    private final ChallengeRepository challengeRepo;
    private final ChallengeScheduler scheduler;
    private final UserRepository userRepo;

    @GetMapping("/today")
    public ResponseEntity<?> getToday(Authentication auth) {
        User user = userRepo.findByEmail(auth.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "User not found"));
        }

        LocalDate today = LocalDate.now();
        DailyChallenge challenge = challengeRepo.findByDate(today).orElse(null);
        if (challenge == null) {
            challenge = scheduler.generateAndSave(today);
        }
        if (challenge == null)
            return ResponseEntity.status(503).body(Map.of("error", "Challenge unavailable"));

        return ResponseEntity.ok(Map.of(
                "title", challenge.getTitle(),
                "type", challenge.getType(),
                "difficulty", challenge.getDifficulty(),
                "topic", challenge.getTopic(),
                "description", challenge.getDescription(),
                "hint", challenge.getHint()));
    }

    @PostMapping("/complete")
    public ResponseEntity<?> completeChallenge(Authentication auth) {
        User user = userRepo.findByEmail(auth.getName()).orElse(null);
        if (user == null) {
            return ResponseEntity.status(401).body(Map.of("error", "User not found"));
        }

        // Update streak
        LocalDate today = LocalDate.now();
        if (user.getLastActiveDate() == null || !user.getLastActiveDate().equals(today)) {
            LocalDate yesterday = today.minusDays(1);
            if (user.getLastActiveDate() != null && user.getLastActiveDate().equals(yesterday)) {
                user.setStreakCurrent(user.getStreakCurrent() + 1);
            } else {
                user.setStreakCurrent(1);
            }

            if (user.getStreakCurrent() > user.getStreakLongest()) {
                user.setStreakLongest(user.getStreakCurrent());
            }
            user.setLastActiveDate(today);
            userRepo.save(user);
        }

        return ResponseEntity.ok(Map.of("message", "Challenge completed", "streak", user.getStreakCurrent()));
    }
}