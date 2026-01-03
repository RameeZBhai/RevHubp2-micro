package com.revhub.notification.repository;

import com.revhub.notification.entity.Notification;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NotificationRepository extends MongoRepository<Notification, String> {
    List<Notification> findByRecipient(String recipient);

    List<Notification> findByRecipientAndIsRead(String recipient, boolean isRead);
}
