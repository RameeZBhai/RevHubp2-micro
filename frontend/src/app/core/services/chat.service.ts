import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, Subject, map } from 'rxjs';
import { AuthService } from './auth.service';
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';

export interface ChatMessage {
  id: string;
  senderId?: string;
  senderUsername: string;
  receiverId?: string;
  receiverUsername: string;
  content: string;
  timestamp: string;
  read: boolean;
  messageType?: string;
}

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  private apiUrl = '/api/chat';
  private stompClient: Client | null = null;
  private messageSubject = new Subject<ChatMessage>();
  public messages$ = this.messageSubject.asObservable();
  private connectionStatus = new BehaviorSubject<boolean>(false);
  public connectionStatus$ = this.connectionStatus.asObservable();

  constructor(private http: HttpClient, private authService: AuthService) {
    this.connectWebSocket();
  }

  connectWebSocket() {
    const user = this.authService.getCurrentUser();
    if (!user) return;

    this.stompClient = new Client({
      webSocketFactory: () => new SockJS('http://localhost:8084/ws'),
      debug: (msg) => console.log('WebSocket:', msg),
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    this.stompClient.onConnect = (frame) => {
      console.log('✅ Connected to WebSocket as:', user.username);
      this.connectionStatus.next(true);

      // Subscribe to user's topic
      this.stompClient?.subscribe(`/topic/user/${user.username}`, (response) => {
        const message = JSON.parse(response.body);
        console.log('📨 WebSocket message received:', message);
        this.messageSubject.next(this.mapMessage(message));
      });
    };

    this.stompClient.onStompError = (frame) => {
      console.error('❌ STOMP error', frame.headers['message']);
      console.error('Details: ' + frame.body);
    };

    this.stompClient.onWebSocketClose = () => {
      this.connectionStatus.next(false);
    };

    this.stompClient.activate();
  }

  private mapMessage(message: any): ChatMessage {
    return {
      ...message,
      senderUsername: message.sender || message.senderUsername,
      receiverUsername: message.receiver || message.receiverUsername,
      read: message.isRead !== undefined ? message.isRead : message.read
    };
  }

  sendWebSocketMessage(message: any) {
    if (this.stompClient && this.stompClient.connected) {
      this.stompClient.publish({
        destination: "/app/chat.sendMessage",
        body: JSON.stringify(message)
      });
    }
  }

  disconnectWebSocket() {
    if (this.stompClient) {
      this.stompClient.deactivate();
      this.connectionStatus.next(false);
    }
  }

  sendMessage(receiverUsername: string, content: string): Observable<ChatMessage> {
    return this.http.post<any>(`${this.apiUrl}/send`, {
      receiver: receiverUsername,
      content
    }).pipe(
      map(msg => this.mapMessage(msg))
    );
  }

  getConversation(username: string): Observable<ChatMessage[]> {
    return this.http.get<any[]>(`${this.apiUrl}/conversation/${username}`).pipe(
      map(messages => messages.map(msg => this.mapMessage(msg)))
    );
  }

  markAsRead(username: string): Observable<string> {
    return this.http.post<string>(`${this.apiUrl}/mark-read/${username}`, {});
  }

  reportPresence(partnerUsername: string | null): Observable<any> {
    const username = this.authService.getCurrentUser()?.username;
    if (!username) return new Observable();

    // We use the notification service endpoint directly or through the gateway
    let params = new Map<string, string>();
    if (partnerUsername) {
      params.set('partner', partnerUsername);
    }

    const httpParams: { [key: string]: string } = {};
    if (partnerUsername) {
      httpParams['partner'] = partnerUsername;
    }

    return this.http.put(`/api/notifications/active-chat`, null, {
      params: httpParams,
      headers: { 'X-User-Name': username }
    });
  }

  getChatContacts(): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/contacts`);
  }

  getUnreadCount(username: string): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/unread-count/${username}`);
  }

  getTotalUnreadCount(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/unread-count`);
  }
}