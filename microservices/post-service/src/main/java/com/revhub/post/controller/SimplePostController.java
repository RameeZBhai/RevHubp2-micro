package com.revhub.post.controller;

import com.revhub.post.entity.Comment;
import com.revhub.post.entity.Post;
import com.revhub.post.service.PostService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.util.*;
import java.security.Principal;

@RestController
@RequestMapping("/posts")
public class SimplePostController {

    @Autowired
    private PostService postService;

    @GetMapping
    public ResponseEntity<?> getAllPosts() {
        List<Post> allPosts = postService.getAllPosts();

        Map<String, Object> response = new HashMap<>();
        response.put("content", allPosts);
        response.put("totalElements", allPosts.size());
        response.put("totalPages", 1);
        response.put("size", 10);
        response.put("number", 0);

        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<?> createPost(@RequestBody Map<String, String> postData, Principal principal) {
        String author = principal != null ? principal.getName() : "anonymous";
        Post post = postService.createPost(postData, author);
        return ResponseEntity.ok(post);
    }

    @PostMapping("/upload")
    public ResponseEntity<?> createPostWithFile(
            @RequestParam("content") String content,
            @RequestParam(value = "file", required = false) MultipartFile file,
            Principal principal) {

        String author = principal != null ? principal.getName() : "anonymous";
        Post post = postService.createPostWithFile(content, file, author);
        return ResponseEntity.ok(post);
    }

    @GetMapping("/images/{filename:.+}")
    public ResponseEntity<org.springframework.core.io.Resource> getImage(@PathVariable String filename) {
        try {
            java.nio.file.Path path = java.nio.file.Paths.get(postService.getUploadDir(), filename);
            org.springframework.core.io.Resource resource = new org.springframework.core.io.UrlResource(
                    Objects.requireNonNull(path.toUri()));

            if (resource.exists() || resource.isReadable()) {
                String contentType = java.nio.file.Files.probeContentType(path);
                if (contentType == null) {
                    contentType = "application/octet-stream";
                }
                return ResponseEntity.ok()
                        .header(org.springframework.http.HttpHeaders.CONTENT_TYPE, contentType)
                        .body(resource);
            } else {
                return ResponseEntity.notFound().build();
            }
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }

    @PostMapping("/{id}/toggle-like")
    public ResponseEntity<?> toggleLike(@PathVariable String id, Principal principal) {
        String username = principal != null ? principal.getName() : "anonymous";
        Map<String, Object> result = postService.toggleLike(id, username);
        if (result == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(result);
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<?> addComment(@PathVariable String id, @RequestBody Map<String, String> commentData,
            Principal principal) {
        String username = principal != null ? principal.getName() : "anonymous";
        Comment comment = postService.addComment(id, commentData.get("content"), username);
        if (comment == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(comment);
    }

    @PostMapping("/{postId}/comments/{commentId}/reply")
    public ResponseEntity<?> addReply(@PathVariable String postId, @PathVariable Long commentId,
            @RequestBody Map<String, String> replyData, Principal principal) {
        String username = principal != null ? principal.getName() : "anonymous";
        Comment reply = postService.addReply(postId, commentId, replyData.get("content"), username);
        if (reply == null)
            return ResponseEntity.notFound().build();
        return ResponseEntity.ok(reply);
    }

    @DeleteMapping("/{postId}/comments/{commentId}/replies/{replyId}")
    public ResponseEntity<?> deleteReply(@PathVariable String postId, @PathVariable Long commentId,
            @PathVariable Long replyId) {
        if (postService.deleteReply(postId, commentId, replyId)) {
            return ResponseEntity.ok("Reply deleted");
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/{id}/comments")
    public ResponseEntity<?> getComments(@PathVariable String id) {
        return ResponseEntity.ok(postService.getComments(id));
    }

    @DeleteMapping("/{postId}/comments/{commentId}")
    public ResponseEntity<?> deleteComment(@PathVariable String postId, @PathVariable Long commentId) {
        if (postService.deleteComment(postId, commentId)) {
            return ResponseEntity.ok("Comment deleted");
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePost(@PathVariable String id) {
        postService.deletePost(id);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Post deleted successfully");
        response.put("postId", id);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/share")
    public ResponseEntity<?> sharePost(@PathVariable String id, Principal principal) {
        String username = principal != null ? principal.getName() : "anonymous";
        return ResponseEntity.ok(postService.sharePost(id, username));
    }

    @GetMapping("/user/{username}")
    public ResponseEntity<?> getUserPosts(@PathVariable String username) {
        return ResponseEntity.ok(postService.getUserPosts(username));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updatePost(@PathVariable String id, @RequestBody Map<String, String> postData) {
        Post post = postService.updatePost(id, postData.get("content"));
        if (post != null)
            return ResponseEntity.ok(post);
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/search")
    public ResponseEntity<?> searchPosts(@RequestParam String query) {
        return ResponseEntity.ok(postService.searchPosts(query));
    }

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok("Post service is running");
    }
}