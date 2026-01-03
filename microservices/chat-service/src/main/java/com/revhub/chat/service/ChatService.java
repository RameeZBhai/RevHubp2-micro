package com.revhub.chat.service;

import com.revhub.chat.entity.ChatMessage;
import com.revhub.chat.repository.MessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ChatService {

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private ChatProducer chatProducer;

    @Autowired
    private SimpMessagingTemplate messagingTemplate;

    public List<ChatMessage> getConversation(String user1, String user2) {
        List<ChatMessage> sent = messageRepository.findBySenderAndReceiver(user1, user2);
        List<ChatMessage> received = messageRepository.findBySenderAndReceiver(user2, user1);
        List<ChatMessage> all = new ArrayList<>();
        all.addAll(sent);
        all.addAll(received);
        all.sort(Comparator.comparing(ChatMessage::getTimestamp));
        return all;
    }

    public long getTotalUnreadCount(String username) {
        return messageRepository.findByReceiverAndIsRead(username, false)
                .stream()
                .map(ChatMessage::getSender)
                .distinct()
                .count();
    }

    public long getUnreadCountFromUser(String receiver, String sender) {
        return messageRepository.findByReceiverAndIsRead(receiver, false)
                .stream()
                .filter(m -> m.getSender().equals(sender))
                .count();
    }

    public void markAsRead(String receiver, String sender) {
        List<ChatMessage> unread = messageRepository.findByReceiverAndIsRead(receiver, false)
                .stream()
                .filter(m -> m.getSender().equals(sender))
                .collect(Collectors.toList());
        for (ChatMessage msg : unread) {
            msg.setRead(true);
        }
        if (!unread.isEmpty()) {
            messageRepository.saveAll(unread);
        }
    }

    public ChatMessage sendMessage(ChatMessage message) {
        message.setTimestamp(LocalDateTime.now());
        message.setRead(false);
        ChatMessage saved = messageRepository.save(message);

        // Send to Kafka for notifications when user is not in active chat
        System.out.println("📤 Sending message to Kafka: " + saved.getId());
        chatProducer.sendMessage(saved);
        System.out.println("✅ Message sent to Kafka successfully");

        // Push via WebSocket for real-time UI update to both sender and receiver
        String receiver = saved.getReceiver();
        String sender = saved.getSender();
        
        System.out.println("Sending WebSocket message to receiver: " + receiver);
        System.out.println("Sending WebSocket message to sender: " + sender);
        
        if (receiver != null) {
            messagingTemplate.convertAndSend(
                    "/topic/user/" + receiver,
                    saved);
            System.out.println("Sent to /topic/user/" + receiver);
        }
        if (sender != null) {
            messagingTemplate.convertAndSend(
                    "/topic/user/" + sender,
                    saved);
            System.out.println("Sent to /topic/user/" + sender);
        }

        return saved;
    }

    public List<String> getAllContacts(String username) {
        try {
            Set<String> contacts = new HashSet<>();
            
            // Get messages where user is sender
            List<ChatMessage> sentMessages = messageRepository.findBySender(username);
            for (ChatMessage msg : sentMessages) {
                if (msg.getReceiver() != null && !msg.getReceiver().isEmpty()) {
                    contacts.add(msg.getReceiver());
                }
            }
            
            // Get messages where user is receiver
            List<ChatMessage> receivedMessages = messageRepository.findByReceiver(username);
            for (ChatMessage msg : receivedMessages) {
                if (msg.getSender() != null && !msg.getSender().isEmpty()) {
                    contacts.add(msg.getSender());
                }
            }
            
            return new ArrayList<>(contacts);
        } catch (Exception e) {
            e.printStackTrace();
            return new ArrayList<>();
        }
    }
}
