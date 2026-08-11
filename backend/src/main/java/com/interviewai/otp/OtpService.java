package com.interviewai.otp;

import com.interviewai.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.Random;

@Service
@RequiredArgsConstructor
public class OtpService {

    private final OtpRepository otpRepo;
    private final JavaMailSender mail;
    private final PasswordEncoder encoder;

    @org.springframework.beans.factory.annotation.Value("${spring.mail.username}")
    private String fromEmail;

    @Transactional
    public void generateAndSendOtp(User user) {
        otpRepo.deleteAllByUser(user);
        String otp = String.format("%06d", new Random().nextInt(999999));
        otpRepo.save(OtpToken.builder()
                .user(user)
                .otpHash(encoder.encode(otp))
                .expiresAt(LocalDateTime.now().plusMinutes(5))
                .build());
        SimpleMailMessage msg = new SimpleMailMessage();
        msg.setFrom(fromEmail);
        msg.setTo(user.getEmail());
        msg.setSubject("InterviewAI — Verification Code");
        msg.setText(
                "Hello " + user.getName() + ",\n\nYour code: " + otp + "\n\nExpires in 5 minutes.\n\n— InterviewAI");
        mail.send(msg);
    }

    public boolean verifyOtp(User user, String raw) {
        OtpToken token = otpRepo.findTopByUserAndUsedFalseOrderByIdDesc(user).orElse(null);
        if (token == null || token.getExpiresAt().isBefore(LocalDateTime.now()))
            return false;
        if (token.getAttempts() >= 5)
            return false;
        if (!encoder.matches(raw, token.getOtpHash())) {
            token.setAttempts(token.getAttempts() + 1);
            otpRepo.save(token);
            return false;
        }
        token.setUsed(true);
        otpRepo.save(token);
        return true;
    }
}