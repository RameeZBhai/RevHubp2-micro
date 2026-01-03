package com.revhub.user.service;

import com.revhub.user.entity.User;
import com.revhub.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    public Optional<User> getProfile(String username) {
        return userRepository.findByUsername(username);
    }

    public List<User> searchUsers(String query) {
        return userRepository.findByUsernameContainingIgnoreCase(query);
    }

    public List<User> getBatchUsers(List<String> usernames) {
        return userRepository.findByUsernameIn(usernames);
    }

    public User updateProfile(String username, String bio, String profilePicture) {
        Optional<User> userOpt = userRepository.findByUsername(username);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (bio != null)
                user.setBio(bio);
            if (profilePicture != null)
                user.setProfilePicture(profilePicture);
            return userRepository.save(Objects.requireNonNull(user));
        }
        return null;
    }

    public User getOrCreateProfile(String username) {
        return userRepository.findByUsername(username).orElseGet(() -> {
            User newUser = new User();
            newUser.setUsername(username);
            newUser.setEmail(username + "@example.com");
            newUser.setBio("New user");
            return userRepository.save(newUser);
        });
    }

    public List<User> getSuggestions() {
        List<User> allUsers = userRepository.findAll();
        int limit = Math.min(allUsers.size(), 5);
        return allUsers.subList(0, limit);
    }
}
