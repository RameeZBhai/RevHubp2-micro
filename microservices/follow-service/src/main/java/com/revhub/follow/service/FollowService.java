package com.revhub.follow.service;

import com.revhub.follow.entity.Follow;
import com.revhub.follow.repository.FollowRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@Transactional
public class FollowService {

    @Autowired
    private FollowRepository followRepository;

    @Autowired
    private FollowProducer followProducer;

    public void followUser(String follower, String followed) {
        if (!followRepository.existsByFollowerUsernameAndFollowingUsername(follower, followed)) {
            Follow follow = new Follow();
            follow.setFollowerUsername(follower);
            follow.setFollowingUsername(followed);
            followRepository.save(follow);
            followProducer.sendFollowEvent(follower, followed);
        }
    }

    @Transactional
    public void unfollowUser(String follower, String followed) {
        try {
            followRepository.deleteByFollowerUsernameAndFollowingUsername(follower, followed);
        } catch (Exception e) {
            throw new RuntimeException("Failed to unfollow user: " + e.getMessage(), e);
        }
    }

    public List<String> getFollowers(String username) {
        return followRepository.findByFollowingUsername(username).stream()
                .map(Follow::getFollowerUsername)
                .collect(Collectors.toList());
    }

    public List<String> getFollowing(String username) {
        return followRepository.findByFollowerUsername(username).stream()
                .map(Follow::getFollowingUsername)
                .collect(Collectors.toList());
    }

    public Map<String, Long> getFollowStats(String username) {
        Map<String, Long> stats = new HashMap<>();
        stats.put("followersCount", followRepository.countByFollowingUsername(username));
        stats.put("followingCount", followRepository.countByFollowerUsername(username));
        return stats;
    }

    public boolean getFollowStatus(String follower, String followed) {
        return followRepository.existsByFollowerUsernameAndFollowingUsername(follower, followed);
    }
}
