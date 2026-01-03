package com.revhub.chat.repository;

import com.revhub.chat.entity.ChatMessage;
import org.springframework.data.mongodb.repository.MongoRepository;
import java.util.List;

public interface MessageRepository extends MongoRepository<ChatMessage, String> {
    List<ChatMessage> findBySenderAndReceiver(String sender, String receiver);

    List<ChatMessage> findByReceiverAndIsRead(String receiver, boolean isRead);
    
    List<ChatMessage> findBySender(String sender);
    
    List<ChatMessage> findByReceiver(String receiver);
}
