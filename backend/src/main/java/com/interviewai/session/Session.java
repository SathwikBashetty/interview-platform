package com.interviewai.session;

import com.interviewai.user.User;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity @Table(name = "sessions")
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class Session {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne @JoinColumn(name = "user_id", nullable = false) private User user;
    @Column(nullable = false) private String type;
    @Column(columnDefinition = "TEXT") private String question;
    private String topic;
    private Integer score;
    @Column(name = "ai_feedback", columnDefinition = "TEXT") private String aiFeedback;
    @Column(name = "created_at") @Builder.Default private LocalDateTime createdAt = LocalDateTime.now();
}