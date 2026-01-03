package com.revhub.chat.controller;

import com.revhub.chat.entity.ChatMessage;
import com.revhub.chat.service.ChatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/chat")
public class ChatController {

    @Autowired
    private ChatService chatService;

    @GetMapping("/conversation/{username}")
    public ResponseEntity<List<ChatMessage>> getConversation(@PathVariable String username, @RequestHeader("X-User-Name") String currentUser) {
        if (currentUser == null || currentUser.isEmpty())
            return ResponseEntity.status(401).build();
        return ResponseEntity.ok(chatService.getConversation(currentUser, username));
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Long> getTotalUnreadCount(@RequestHeader("X-User-Name") String username) {
        if (username == null || username.isEmpty())
            return ResponseEntity.status(401).build();
        return ResponseEntity.ok(chatService.getTotalUnreadCount(username));
    }

    @GetMapping("/unread-count/{username}")
    public ResponseEntity<Long> getUnreadCountFromUser(@PathVariable String username, @RequestHeader("X-User-Name") String currentUser) {
        if (currentUser == null || currentUser.isEmpty())
            return ResponseEntity.status(401).build();
        return ResponseEntity.ok(chatService.getUnreadCountFromUser(currentUser, username));
    }

    @PostMapping("/mark-read/{username}")
    public ResponseEntity<Void> markAsRead(@PathVariable String username, @RequestHeader("X-User-Name") String currentUser) {
        if (currentUser == null || currentUser.isEmpty())
            return ResponseEntity.status(401).build();
        chatService.markAsRead(currentUser, username);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/send")
    public ResponseEntity<ChatMessage> sendMessage(@RequestBody ChatMessage message, @RequestHeader("X-User-Name") String username) {
        if (username == null || username.isEmpty())
            return ResponseEntity.status(401).build();
        
        // Validate message has receiver
        if (message.getReceiver() == null || message.getReceiver().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        
        message.setSender(username);
        return ResponseEntity.ok(chatService.sendMessage(message));
    }

    @GetMapping("/contacts")
    public ResponseEntity<List<String>> getAllContacts(@RequestHeader("X-User-Name") String username) {
        try {
            if (username == null || username.isEmpty()) {
                return ResponseEntity.status(401).build();
            }
            List<String> contacts = chatService.getAllContacts(username);
            return ResponseEntity.ok(contacts);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(new ArrayList<>());
        }
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Chat service is running");
    }
}
