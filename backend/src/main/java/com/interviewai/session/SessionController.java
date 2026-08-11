package com.interviewai.session;

import com.interviewai.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionRepository sessionRepo;
    private final UserRepository userRepo;

    @PostMapping
    public ResponseEntity<?> save(@RequestBody Map<String, Object> body, Authentication auth) {
        User user = userRepo.findByEmail(auth.getName()).orElseThrow();

        Session session = Session.builder()
                .user(user)
                .type((String) body.get("type"))
                .question((String) body.get("question"))
                .topic((String) body.getOrDefault("topic", ""))
                .score((Integer) body.get("score"))
                .build();
        sessionRepo.save(session);

        // Update streak and activity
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

        return ResponseEntity.ok(Map.of("message", "Session saved", "streak", user.getStreakCurrent()));
    }

    @GetMapping
    public ResponseEntity<?> getAll(Authentication auth) {
        User user = userRepo.findByEmail(auth.getName()).orElseThrow();
        List<Map<String, Object>> sessions = sessionRepo.findByUserOrderByCreatedAtDesc(user)
                .stream().map(s -> Map.<String, Object>of(
                        "id", s.getId(),
                        "type", s.getType(),
                        "question", s.getQuestion() != null ? s.getQuestion() : "",
                        "topic", s.getTopic() != null ? s.getTopic() : "",
                        "score", s.getScore() != null ? s.getScore() : 0,
                        "date", s.getCreatedAt().toString()))
                .collect(Collectors.toList());
        return ResponseEntity.ok(sessions);
    }

    @GetMapping("/streak")
    public ResponseEntity<?> getStreak(Authentication auth) {
        User user = userRepo.findByEmail(auth.getName()).orElseThrow();
        return ResponseEntity.ok(Map.of(
                "current", user.getStreakCurrent(),
                "longest", user.getStreakLongest(),
                "lastActiveDate", user.getLastActiveDate()));
    }
}