package com.revhub.notification.controller;

import com.revhub.notification.entity.Notification;
import com.revhub.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @GetMapping
    public ResponseEntity<List<Notification>> getNotifications(@RequestHeader("X-User-Name") String username) {
        if (username == null || username.isEmpty())
            return ResponseEntity.status(401).build();
        return ResponseEntity.ok(notificationService.getNotificationsForUser(username));
    }

    @PostMapping
    public ResponseEntity<Notification> createNotification(@RequestBody Notification notification) {
        return ResponseEntity.ok(notificationService.createNotification(notification));
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> markAllAsRead(@RequestHeader("X-User-Name") String username) {
        if (username == null || username.isEmpty())
            return ResponseEntity.status(401).build();
        notificationService.markAllAsRead(username);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markAsRead(@PathVariable String id) {
        if (notificationService.markAsRead(id)) {
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/unread-count")
    public ResponseEntity<Long> getUnreadCount(@RequestHeader("X-User-Name") String username) {
        if (username == null || username.isEmpty())
            return ResponseEntity.status(401).build();
        return ResponseEntity.ok(notificationService.getUnreadCount(username));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNotification(@PathVariable String id,
            @RequestHeader("X-User-Name") String username) {
        if (username == null || username.isEmpty())
            return ResponseEntity.status(401).build();
        if (notificationService.deleteNotification(id, username)) {
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    @PutMapping("/active-chat")
    public ResponseEntity<Void> setActiveChat(@RequestHeader("X-User-Name") String username,
            @RequestParam(required = false) String partner) {
        if (username == null || username.isEmpty())
            return ResponseEntity.status(401).build();
        notificationService.setActiveChat(username, partner);
        return ResponseEntity.ok().build();
    }

    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Notification service is running");
    }
}