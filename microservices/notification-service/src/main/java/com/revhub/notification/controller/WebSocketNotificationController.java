package com.revhub.notification.controller;

import com.revhub.notification.entity.Notification;
import com.revhub.notification.service.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class WebSocketNotificationController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private NotificationService notificationService;

    @MessageMapping("/notification.send")
    public void sendNotification(@Payload Notification notification) {
        // Save notification to database
        Notification savedNotification = notificationService.createNotification(notification);
        
        // Send to recipient's topic
        messagingTemplate.convertAndSend("/topic/notifications/" + savedNotification.getRecipient(), savedNotification);
    }
}