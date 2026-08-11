package com.interviewai.user;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private String name;
    @Column(unique = true, nullable = false)
    private String email;
    @Column(name = "password_hash", nullable = false)
    private String passwordHash;
    @Column(name = "is_verified")
    @Builder.Default
    private boolean isVerified = false;
    @Builder.Default
    private String plan = "free";
    @Column(name = "created_at")
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
    @Column(name = "streak_current")
    @Builder.Default
    private int streakCurrent = 0;
    @Column(name = "streak_longest")
    @Builder.Default
    private int streakLongest = 0;
    @Column(name = "last_active_date")
    private LocalDate lastActiveDate;
}