package com.interviewai.otp;

import com.interviewai.user.User;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface OtpRepository extends JpaRepository<OtpToken, Long> {
    Optional<OtpToken> findTopByUserAndUsedFalseOrderByIdDesc(User user);

    void deleteAllByUser(User user);
}