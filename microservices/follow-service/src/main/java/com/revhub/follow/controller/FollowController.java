package com.revhub.follow.controller;

import com.revhub.follow.service.FollowService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/follow")
public class FollowController {

    @Autowired
    private FollowService followService;

    @PostMapping("/{userId}/follow/{target}")
    public ResponseEntity<Void> followUser(@PathVariable String userId, @PathVariable String target) {
        followService.followUser(userId, target);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{userId}/unfollow/{target}")
    public ResponseEntity<Void> unfollowUser(@PathVariable String userId, @PathVariable String target) {
        followService.unfollowUser(userId, target);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{userId}/followers")
    public ResponseEntity<List<String>> getFollowers(@PathVariable String userId) {
        return ResponseEntity.ok(followService.getFollowers(userId));
    }

    @GetMapping("/{userId}/following")
    public ResponseEntity<List<String>> getFollowing(@PathVariable String userId) {
        return ResponseEntity.ok(followService.getFollowing(userId));
    }

    @GetMapping("/{userId}/stats")
    public ResponseEntity<Map<String, Long>> getFollowStats(@PathVariable String userId) {
        return ResponseEntity.ok(followService.getFollowStats(userId));
    }

    @DeleteMapping("/{userId}/remove-follower/{follower}")
    public ResponseEntity<Void> removeFollower(@PathVariable String userId, @PathVariable String follower) {
        followService.unfollowUser(follower, userId);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/{userId}/status/{target}")
    public ResponseEntity<Boolean> getFollowStatus(@PathVariable String userId, @PathVariable String target) {
        return ResponseEntity.ok(followService.getFollowStatus(userId, target));
    }
}