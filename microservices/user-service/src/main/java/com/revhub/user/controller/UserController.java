package com.revhub.user.controller;

import com.revhub.user.entity.User;
import com.revhub.user.dto.LoginRequest;
import com.revhub.user.dto.RegisterRequest;
import com.revhub.user.dto.UserProfile;
import com.revhub.user.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping
public class UserController {

    @Autowired
    private UserService userService;

    @PostMapping("/users/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.ok("User registered successfully");
    }

    @PostMapping("/users/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        return ResponseEntity.ok("Login successful");
    }

    @GetMapping("/profile/id/{id}")
    public ResponseEntity<?> getProfile(@PathVariable String id) {
        return ResponseEntity.ok("User profile for ID: " + id);
    }

    @PutMapping("/users/profile/{id}")
    public ResponseEntity<?> updateProfile(@PathVariable String id, @RequestBody Object profile) {
        return ResponseEntity.ok("Profile updated for ID: " + id);
    }

    @PostMapping("/users/verify-token")
    public ResponseEntity<?> verifyToken(@RequestHeader("Authorization") String token) {
        return ResponseEntity.ok("Token valid");
    }

    @GetMapping("/profile/{username}")
    public ResponseEntity<?> getProfileByUsername(@PathVariable String username) {
        try {
            User userProfile = userService.getOrCreateProfile(username);
            if (userProfile != null) {
                return ResponseEntity.ok(userProfile);
            }
            return ResponseEntity.status(404).body("User profile not found for: " + username);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error retrieving profile: " + e.getMessage());
        }
    }

    @GetMapping("/profile/{username}/posts")
    public ResponseEntity<?> getUserPosts(@PathVariable String username) {
        List<Object> posts = new ArrayList<>();
        return ResponseEntity.ok(posts);
    }

    @GetMapping("/profile/all")
    public ResponseEntity<?> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @GetMapping("/profile/follow-status/{username}")
    public ResponseEntity<?> getFollowStatus(@PathVariable String username) {
        Map<String, String> response = new HashMap<>();
        response.put("status", "NOT_FOLLOWING");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/profile/follow/{username}")
    public ResponseEntity<?> followUser(@PathVariable String username) {
        Map<String, String> response = new HashMap<>();
        response.put("message", "Successfully followed " + username);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/profile/unfollow/{username}")
    public ResponseEntity<?> unfollowUser(@PathVariable String username) {
        Map<String, String> response = new HashMap<>();
        response.put("message", "Successfully unfollowed " + username);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/profile/cancel-request/{username}")
    public ResponseEntity<?> cancelFollowRequest(@PathVariable String username) {
        Map<String, String> response = new HashMap<>();
        response.put("message", "Follow request cancelled");
        return ResponseEntity.ok(response);
    }

    @GetMapping("/profile/{username}/followers")
    public ResponseEntity<?> getFollowers(@PathVariable String username) {
        List<UserProfile> followers = new ArrayList<>();
        return ResponseEntity.ok(followers);
    }

    @DeleteMapping("/profile/remove-follower/{username}")
    public ResponseEntity<?> removeFollower(@PathVariable String username) {
        Map<String, String> response = new HashMap<>();
        response.put("message", "Follower removed successfully");
        return ResponseEntity.ok(response);
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateCurrentProfile(
            @RequestHeader(value = "X-User-Name", defaultValue = "") String headerUsername,
            @RequestBody Map<String, Object> updates) {
        if (headerUsername.isEmpty()) {
            return ResponseEntity.badRequest().body("User not authenticated");
        }
        User updatedUser = userService.updateProfile(headerUsername, (String) updates.get("bio"),
                (String) updates.get("profilePicture"));
        if (updatedUser != null) {
            return ResponseEntity.ok(updatedUser);
        }
        return ResponseEntity.status(404).body("User not found");
    }

    @GetMapping("/profile/search")
    public ResponseEntity<?> searchUsers(@RequestParam String query) {
        return ResponseEntity.ok(userService.searchUsers(query));
    }

    @GetMapping("/profile/{username}/following")
    public ResponseEntity<?> getFollowing(@PathVariable String username) {
        List<UserProfile> following = new ArrayList<>();
        return ResponseEntity.ok(following);
    }

    @GetMapping("/suggestions")
    public ResponseEntity<?> getSuggestions() {
        return ResponseEntity.ok(userService.getSuggestions());
    }

    @PostMapping("/profile/batch-users")
    public ResponseEntity<?> fetchUsersByUsernames(@RequestBody List<String> usernames) {
        return ResponseEntity.ok(userService.getBatchUsers(usernames));
    }

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok("User service is running");
    }
}
