package com.interviewai.auth;

import com.interviewai.otp.OtpService;
import com.interviewai.user.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final JwtService jwtService;
    private final OtpService otpService;

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody Map<String, String> body) {
        try {
            String email = body.get("email");
            if (userRepo.existsByEmail(email))
                return ResponseEntity.badRequest().body(Map.of("error", "Email already registered"));
            User user = User.builder()
                    .name(body.get("name")).email(email)
                    .passwordHash(encoder.encode(body.get("password")))
                    .isVerified(false).build();
            userRepo.save(user);
            otpService.generateAndSendOtp(user);
            return ResponseEntity.ok(Map.of("message", "OTP sent to " + email));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("error", "Signup failed: " + e.getMessage()));
        }
    }

    @org.springframework.transaction.annotation.Transactional
    @PostMapping("/verify-otp")
    public ResponseEntity<?> verifyOtp(@RequestBody Map<String, String> body) {
        User user = userRepo.findByEmail(body.get("email")).orElse(null);
        if (user == null)
            return ResponseEntity.badRequest().body(Map.of("error", "User not found"));
        if (!otpService.verifyOtp(user, body.get("otp")))
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid or expired OTP"));
        user.setVerified(true);
        userRepo.save(user);
        return ResponseEntity.ok(buildAuthResponse(user));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        User user = userRepo.findByEmail(body.get("email")).orElse(null);
        if (user == null || !encoder.matches(body.get("password"), user.getPasswordHash()))
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid credentials"));
        if (!user.isVerified())
            return ResponseEntity.badRequest().body(Map.of("error", "Email not verified"));
        return ResponseEntity.ok(buildAuthResponse(user));
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(@RequestBody Map<String, String> body) {
        String rt = body.get("refreshToken");
        if (!jwtService.isTokenValid(rt))
            return ResponseEntity.status(401).body(Map.of("error", "Invalid refresh token"));
        return ResponseEntity.ok(Map.of("accessToken", jwtService.generateAccessToken(jwtService.extractEmail(rt))));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<?> resendOtp(@RequestBody Map<String, String> body) {
        User user = userRepo.findByEmail(body.get("email")).orElse(null);
        if (user == null)
            return ResponseEntity.badRequest().body(Map.of("error", "User not found"));
        otpService.generateAndSendOtp(user);
        return ResponseEntity.ok(Map.of("message", "OTP resent"));
    }

    private Map<String, Object> buildAuthResponse(User user) {
        return Map.of(
                "accessToken", jwtService.generateAccessToken(user.getEmail()),
                "refreshToken", jwtService.generateRefreshToken(user.getEmail()),
                "user", Map.of("name", user.getName(), "email", user.getEmail(), "plan", user.getPlan()));
    }
}