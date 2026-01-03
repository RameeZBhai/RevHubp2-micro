package com.revhub.chat.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.revhub.chat.entity.ChatMessage;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
public class ChatProducer {

    @Autowired
    private KafkaTemplate<String, String> kafkaTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    private static final String TOPIC = "chat-messages";

    public void sendMessage(ChatMessage message) {
        System.out.println("📤 ChatProducer.sendMessage called for: " + message.getId());
        try {
            String jsonMessage = objectMapper.writeValueAsString(message);
            System.out.println("📤 Sending to Kafka topic: " + TOPIC);
            kafkaTemplate.send(TOPIC, jsonMessage);
            System.out.println("✅ Message sent to Kafka successfully: " + message.getId());
        } catch (JsonProcessingException e) {
            System.err.println("❌ Error sending message to Kafka: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
