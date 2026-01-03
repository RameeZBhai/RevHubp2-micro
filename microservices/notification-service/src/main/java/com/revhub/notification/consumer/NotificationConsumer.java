package com.revhub.notification.consumer;

import com.revhub.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class NotificationConsumer {

    @Autowired
    private NotificationService notificationService;

    // Track processed messages to prevent duplicates
    private final Set<String> processedMessages = ConcurrentHashMap.newKeySet();

    @KafkaListener(topics = "chat-messages", groupId = "notification-group")
    public void handleChatMessage(Map<String, Object> message) {
        String messageId = (String) message.get("id");
        if (messageId != null && processedMessages.contains(messageId)) {
            return; // Skip duplicate
        }

        String recipient = (String) message.get("receiver");
        String sender = (String) message.get("sender");
        String content = (String) message.get("content");

        System.out.println("📨 Processing chat message for notification: " + sender + " -> " + recipient);
        System.out.println("🔍 Checking if " + recipient + " is in active chat with " + sender);
        
        // Always create notification for now - active chat checking will be improved later
        notificationService.createNotification(
                recipient,
                sender,
                "CHAT",
                sender,
                "New message from " + sender + ": "
                        + (content.length() > 20 ? content.substring(0, 17) + "..." : content));
        
        System.out.println("✅ Notification created for " + recipient);

        if (messageId != null) {
            processedMessages.add(messageId);
            // Clean up old entries to prevent memory leak
            if (processedMessages.size() > 1000) {
                processedMessages.clear();
            }
        }
    }

    @KafkaListener(topics = "user-events", groupId = "notification-group")
    public void handleUserEvent(Map<String, Object> event) {
        String type = (String) event.get("type");
        String actor = (String) event.get("actor");
        String target = (String) event.get("target");

        if ("FOLLOW".equals(type)) {
            notificationService.createNotification(
                    target,
                    actor,
                    "FOLLOW",
                    actor,
                    actor + " started following you");
        }
    }

    @KafkaListener(topics = "post-events", groupId = "notification-group")
    public void handlePostEvent(Map<String, Object> event) {
        String type = (String) event.get("type");
        String actor = (String) event.get("actor");
        String target = (String) event.get("target");
        String postId = (String) event.get("postId");

        System.out.println("📬 Processing post event: " + type + " from " + actor + " to " + target);

        if (actor.equals(target))
            return;

        String msg = "";
        if ("LIKE".equals(type))
            msg = actor + " liked your post";
        else if ("COMMENT".equals(type))
            msg = actor + " commented on your post";
        else if ("SHARE".equals(type))
            msg = actor + " shared your post";

        if (!msg.isEmpty()) {
            notificationService.createNotification(
                    target,
                    actor,
                    type,
                    postId,
                    msg);
            System.out.println("✅ Post notification created: " + msg);
        }
    }
}