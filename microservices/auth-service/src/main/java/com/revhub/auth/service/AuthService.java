package com.revhub.auth.service;

import com.revhub.auth.entity.User;
import com.revhub.auth.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    @Autowired
    private EmailService emailService;

    @Autowired
    private UserRepository userRepository;

    public Optional<User> findByUsername(String username) {
        return userRepository.findByUsername(username);
    }

    public boolean existsByEmail(String email) {
        return userRepository.existsByEmail(email);
    }

    public boolean existsByUsername(String username) {
        return userRepository.existsByUsername(username);
    }

    public void saveUser(User user) {
        userRepository.save(user);
    }

    public void generateAndSendOTP(String email) throws Exception {
        emailService.generateAndSendOTP(email);
    }

    public boolean verifyOTP(String email, String otp) {
        return emailService.verifyOTP(email, otp);
    }

    public void markUserVerified(String email) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setVerified(true);
            userRepository.save(user);
        }
    }

    public void resetPassword(String email, String newPassword) {
        Optional<User> userOpt = userRepository.findByEmail(email);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setPassword(newPassword);
            userRepository.save(user);
        }
    }

    public void clearAllData() {
        userRepository.deleteAll();
        emailService.clearOTPs();
    }

    public String generateJwtToken(String username) {
        long expirationTime = System.currentTimeMillis() + 86400000; // 24 hours
        return "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9." +
                java.util.Base64.getEncoder().encodeToString(
                        ("{\"sub\":\"" + username + "\",\"exp\":" + expirationTime + "}").getBytes())
                + ".signature";
    }
}
