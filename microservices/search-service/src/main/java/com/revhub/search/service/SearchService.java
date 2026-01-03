package com.revhub.search.service;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class SearchService {

    @Autowired
    private RestTemplate restTemplate;

    private static final String POST_SERVICE_URL = "http://localhost:8083/posts/search?query=";
    private static final String USER_SERVICE_URL = "http://localhost:8089/profile/search?query=";

    public Object searchPosts(String query) {
        try {
            return restTemplate.getForObject(POST_SERVICE_URL + query, Object.class);
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    public Object searchUsers(String query) {
        try {
            return restTemplate.getForObject(USER_SERVICE_URL + query, Object.class);
        } catch (Exception e) {
            return new ArrayList<>();
        }
    }

    public List<String> getSuggestions() {
        List<String> suggestions = new ArrayList<>();
        suggestions.add("trending-topic");
        suggestions.add("active-user");
        return suggestions;
    }

    public List<Map<String, String>> getTrendingTopics() {
        List<Map<String, String>> trending = new ArrayList<>();
        Map<String, String> topic = new HashMap<>();
        topic.put("name", "#SpringCloud");
        topic.put("count", "120");
        trending.add(topic);
        return trending;
    }
}
