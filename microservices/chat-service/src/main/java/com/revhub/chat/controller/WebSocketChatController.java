package com.revhub.chat.controller;

import com.revhub.chat.entity.ChatMessage;
import com.revhub.chat.service.ChatService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;

@Controller
public class WebSocketChatController {

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    @Autowired
    private ChatService chatService;

    @MessageMapping("/chat.sendMessage")
    public void sendMessage(@Payload ChatMessage chatMessage) {
        // Save message to database
        ChatMessage savedMessage = chatService.sendMessage(chatMessage);
        
        // Send to receiver's topic
        messagingTemplate.convertAndSend("/topic/user/" + savedMessage.getReceiver(), savedMessage);
        
        // Send to sender's topic for confirmation
        messagingTemplate.convertAndSend("/topic/user/" + savedMessage.getSender(), savedMessage);
    }
}