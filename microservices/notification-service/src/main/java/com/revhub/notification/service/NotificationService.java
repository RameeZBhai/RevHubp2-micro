package com.revhub.notification.service;

import com.revhub.notification.entity.Notification;
import com.revhub.notification.repository.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    // Track which user is actively chatting with whom
    // Map: recipient -> activePartner
    private final java.util.Map<String, String> activeChats = new java.util.concurrent.ConcurrentHashMap<>();

    public void setActiveChat(String user, String partner) {
        if (partner == null || partner.isEmpty()) {
            activeChats.remove(user);
        } else {
            activeChats.put(user, partner);
        }
    }

    public boolean isUserInChatWith(String user, String partner) {
        String activePartner = activeChats.get(user);
        return activePartner != null && activePartner.equalsIgnoreCase(partner);
    }

    public List<Notification> getNotificationsForUser(String username) {
        List<Notification> notifications = notificationRepository.findByRecipient(username);
        notifications.sort((a, b) -> b.getTimestamp().compareTo(a.getTimestamp()));
        return notifications;
    }

    public Notification createNotification(Notification notification) {
        if (notification.getTimestamp() == null) {
            notification.setTimestamp(LocalDateTime.now());
        }
        Notification saved = notificationRepository.save(notification);

        // Send real-time notification via WebSocket
        messagingTemplate.convertAndSend("/topic/notifications/" + notification.getRecipient(), saved);

        return saved;
    }

    public void markAllAsRead(String username) {
        List<Notification> notifications = notificationRepository.findByRecipientAndIsRead(username, false);
        for (Notification n : notifications) {
            n.setRead(true);
        }
        notificationRepository.saveAll(notifications);
    }

    public boolean markAsRead(String id) {
        Optional<Notification> notificationOpt = notificationRepository.findById(id);
        if (notificationOpt.isPresent()) {
            Notification n = notificationOpt.get();
            n.setRead(true);
            notificationRepository.save(n);
            return true;
        }
        return false;
    }

    public long getUnreadCount(String username) {
        return notificationRepository.findByRecipientAndIsRead(username, false).size();
    }

    public boolean deleteNotification(String id, String username) {
        Optional<Notification> notificationOpt = notificationRepository.findById(id);
        if (notificationOpt.isPresent()) {
            Notification notification = notificationOpt.get();
            // Only allow users to delete their own notifications
            if (Objects.equals(notification.getRecipient(), username)) {
                notificationRepository.deleteById(id);
                return true;
            }
        }
        return false;
    }

    public void createNotification(String recipient, String actor, String type, String targetId, String content) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setActor(actor);
        notification.setType(type);
        notification.setTargetId(targetId);
        notification.setMessage(content);
        notification.setTimestamp(LocalDateTime.now());
        notification.setRead(false);
        Notification saved = notificationRepository.save(notification);

        // Send real-time notification via WebSocket
        messagingTemplate.convertAndSend("/topic/notifications/" + recipient, saved);
    }
}
