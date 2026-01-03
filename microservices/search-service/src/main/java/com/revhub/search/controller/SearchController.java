package com.revhub.search.controller;

import com.revhub.search.service.SearchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/search")
public class SearchController {

    @Autowired
    private SearchService searchService;

    @GetMapping("/posts")
    public ResponseEntity<?> searchPosts(@RequestParam String query) {
        return ResponseEntity.ok(searchService.searchPosts(query));
    }

    @GetMapping("/users")
    public ResponseEntity<?> searchUsers(@RequestParam String query) {
        return ResponseEntity.ok(searchService.searchUsers(query));
    }

    @GetMapping("/suggestions")
    public ResponseEntity<?> getSuggestions() {
        return ResponseEntity.ok(searchService.getSuggestions());
    }

    @GetMapping("/trending")
    public ResponseEntity<?> getTrendingTopics() {
        return ResponseEntity.ok(searchService.getTrendingTopics());
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Search service is running");
    }
}
