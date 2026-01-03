package com.revhub.post.service;

import com.revhub.post.entity.Comment;
import com.revhub.post.entity.Post;
import com.revhub.post.repository.PostRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.atomic.AtomicLong;

@Service
public class PostService {

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private PostProducer postProducer;
    
    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Value("${app.upload-dir}")
    private String uploadDir;

    private final AtomicLong commentIdGenerator = new AtomicLong(1);

    @PostConstruct
    public void init() {
        try {
            if (uploadDir != null && !uploadDir.isEmpty()) {
                java.nio.file.Paths.get(uploadDir).toFile().mkdirs();
            }
        } catch (Exception e) {
            System.err.println("Failed to create upload directory: " + e.getMessage());
        }

        long maxCommentId = postRepository.findAll().stream()
                .flatMap(p -> p.getComments().stream())
                .mapToLong(c -> c.getId() != null ? c.getId() : 0)
                .max().orElse(0);

        long maxReplyId = postRepository.findAll().stream()
                .flatMap(p -> p.getComments().stream())
                .flatMap(c -> c.getReplies().stream())
                .mapToLong(r -> r.getId() != null ? r.getId() : 0)
                .max().orElse(0);

        commentIdGenerator.set(Math.max(maxCommentId, maxReplyId) + 1);
    }

    public List<Post> getAllPosts() {
        List<Post> allPosts = postRepository.findAll();
        allPosts.sort((a, b) -> b.getCreatedDate().compareTo(a.getCreatedDate()));
        return allPosts;
    }

    public Post createPost(Map<String, String> postData, String author) {
        Post post = new Post();
        post.setContent(postData.get("content"));
        post.setAuthor(author);
        post.setImageUrl(postData.getOrDefault("imageUrl", ""));
        post.setCreatedDate(Instant.now().toString());
        Post savedPost = postRepository.save(post);
        
        // Send real-time update via WebSocket
        messagingTemplate.convertAndSend("/topic/posts/new", savedPost);
        
        return savedPost;
    }

    public Post createPostWithFile(String content, MultipartFile file, String author) {
        String imageUrl = "";
        String tempIdForFile = UUID.randomUUID().toString();

        if (file != null && !file.isEmpty()) {
            try {
                String originalFilename = file.getOriginalFilename();
                String extension = "";
                if (originalFilename != null && originalFilename.contains(".")) {
                    extension = originalFilename.substring(originalFilename.lastIndexOf("."));
                }
                String fileName = System.currentTimeMillis() + "_" + tempIdForFile + extension;
                File dest = new File(uploadDir, fileName);
                file.transferTo(dest);
                imageUrl = "/api/posts/images/" + fileName;
            } catch (IOException e) {
                e.printStackTrace();
            }
        }

        Post post = new Post();
        post.setContent(content);
        post.setAuthor(author);
        post.setImageUrl(imageUrl);
        post.setCreatedDate(Instant.now().toString());
        return postRepository.save(post);
    }

    public Map<String, Object> toggleLike(String id, String username) {
        Optional<Post> postOpt = postRepository.findById(id);
        if (postOpt.isEmpty())
            return null;

        Post post = postOpt.get();
        Set<String> likes = post.getLikes();
        boolean isLiked;
        if (likes.contains(username)) {
            likes.remove(username);
            isLiked = false;
        } else {
            likes.add(username);
            isLiked = true;
            postProducer.sendEvent("LIKE", username, post.getAuthor(), post.getId());
        }

        post.setLikesCount(likes.size());
        postRepository.save(post);

        Map<String, Object> response = new HashMap<>();
        response.put("likesCount", likes.size());
        response.put("isLiked", isLiked);
        return response;
    }

    public Comment addComment(String postId, String content, String username) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty())
            return null;

        Post post = postOpt.get();
        Comment comment = new Comment();
        comment.setId(commentIdGenerator.getAndIncrement());
        comment.setContent(content);
        comment.setAuthor(username);
        comment.setTimestamp(Instant.now().toString());

        post.getComments().add(comment);
        post.setCommentsCount(post.getComments().size());
        postRepository.save(post);

        // Send WebSocket update
        messagingTemplate.convertAndSend("/topic/comments", 
            Map.of("postId", postId, "comment", comment));

        postProducer.sendEvent("COMMENT", username, post.getAuthor(), post.getId());
        return comment;
    }

    public Comment addReply(String postId, Long commentId, String content, String username) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty())
            return null;

        Post post = postOpt.get();
        for (Comment comment : post.getComments()) {
            if (comment.getId().equals(commentId)) {
                Comment reply = new Comment();
                reply.setId(commentIdGenerator.getAndIncrement());
                reply.setContent(content);
                reply.setAuthor(username);
                reply.setTimestamp(Instant.now().toString());

                comment.getReplies().add(reply);
                postRepository.save(post);
                return reply;
            }
        }
        return null;
    }

    public boolean deleteReply(String postId, Long commentId, Long replyId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty())
            return false;

        Post post = postOpt.get();
        for (Comment comment : post.getComments()) {
            if (comment.getId().equals(commentId)) {
                if (comment.getReplies().removeIf(r -> r.getId().equals(replyId))) {
                    postRepository.save(post);
                    return true;
                }
            }
        }
        return false;
    }

    public List<Comment> getComments(String id) {
        return postRepository.findById(id).map(Post::getComments).orElse(new ArrayList<>());
    }

    public boolean deleteComment(String postId, Long commentId) {
        Optional<Post> postOpt = postRepository.findById(postId);
        if (postOpt.isEmpty())
            return false;

        Post post = postOpt.get();
        if (post.getComments().removeIf(c -> c.getId().equals(commentId))) {
            post.setCommentsCount(post.getComments().size());
            postRepository.save(post);
            return true;
        }
        return false;
    }

    public void deletePost(String id) {
        postRepository.deleteById(id);
    }

    public Map<String, Object> sharePost(String id, String username) {
        Optional<Post> postOpt = postRepository.findById(id);
        Map<String, Object> response = new HashMap<>();
        if (postOpt.isPresent()) {
            Post post = postOpt.get();
            post.setSharesCount(post.getSharesCount() + 1);
            postRepository.save(post);
            postProducer.sendEvent("SHARE", username, post.getAuthor(), post.getId());
            response.put("sharesCount", post.getSharesCount());
        } else {
            response.put("sharesCount", 0);
        }
        return response;
    }

    public List<Post> getUserPosts(String username) {
        List<Post> allPosts = postRepository.findAll();
        List<Post> userPosts = new ArrayList<>();
        for (Post post : allPosts) {
            if (username.equals(post.getAuthor())) {
                userPosts.add(post);
            }
        }
        return userPosts;
    }

    public Post updatePost(String id, String content) {
        Optional<Post> postOpt = postRepository.findById(id);
        if (postOpt.isPresent()) {
            Post post = postOpt.get();
            post.setContent(content);
            return postRepository.save(post);
        }
        return null;
    }

    public List<Post> searchPosts(String query) {
        List<Post> allPosts = postRepository.findAll();
        List<Post> matchingPosts = new ArrayList<>();
        String lowerQuery = query.toLowerCase();
        for (Post post : allPosts) {
            if (post.getContent() != null && post.getContent().toLowerCase().contains(lowerQuery)) {
                matchingPosts.add(post);
            }
        }
        matchingPosts.sort((a, b) -> b.getCreatedDate().compareTo(a.getCreatedDate()));
        return matchingPosts;
    }

    public String getUploadDir() {
        return uploadDir;
    }
}
