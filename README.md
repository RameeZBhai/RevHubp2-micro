# RevHub - Social Media Platform

A full-stack social media platform built with Angular frontend and Spring Boot microservices.

## Features
- User authentication and profiles
- Post creation with images/videos
- Real-time chat messaging
- Follow/unfollow system
- Notifications
- Search functionality
- Feed management

## Tech Stack
- **Frontend**: Angular 18, TypeScript
- **Backend**: Spring Boot microservices
- **Database**: MySQL
- **Message Queue**: Apache Kafka
- **Real-time**: WebSocket (STOMP)

## Prerequisites
- Node.js 18+
- Java 17+
- MySQL 8.0+
- Apache Kafka
- Maven

## Quick Start

### 1. Start Infrastructure
```bash
# Start MySQL and Kafka
start_infrastructure.bat
```

### 2. Start Microservices
Start each service in separate terminals:
```bash
# API Gateway (Port 8080)
cd microservices/api-gateway
mvn spring-boot:run

# User Service (Port 8089)
cd microservices/user-service
mvn spring-boot:run

# Post Service (Port 8081)
cd microservices/post-service
mvn spring-boot:run

# Chat Service (Port 8082)
cd microservices/chat-service
mvn spring-boot:run

# Follow Service (Port 8083)
cd microservices/follow-service
mvn spring-boot:run

# Notification Service (Port 8084)
cd microservices/notification-service
mvn spring-boot:run

# Search Service (Port 8085)
cd microservices/search-service
mvn spring-boot:run

# Auth Service (Port 8086)
cd microservices/auth-service
mvn spring-boot:run
```

### 3. Start Frontend
```bash
cd frontend
npm install
npm start
```

## Access
- **Frontend**: http://localhost:4200
- **API Gateway**: http://localhost:8080

## Default Users
- Username: `Rameezshaik`
- Username: `rafi`

## Architecture
- **Microservices**: Independent services with dedicated databases
- **API Gateway**: Single entry point for all requests
- **Event-driven**: Kafka for async communication
- **Real-time**: WebSocket for chat and notifications