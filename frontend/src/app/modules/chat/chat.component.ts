import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService, ChatMessage } from '../../core/services/chat.service';
import { AuthService } from '../../core/services/auth.service';
import { ProfileService } from '../../core/services/profile.service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrl: './chat.component.css'
})
export class ChatComponent implements OnInit {
  contacts: string[] = [];
  selectedChat: string | null = null;
  messages: { [key: string]: ChatMessage[] } = {};
  newMessage = '';
  currentUser: any = null;
  isLoading = true;
  searchQuery = '';
  searchResults: any[] = [];
  followingList: any[] = [];

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
    private profileService: ProfileService
  ) { }

  ngOnInit() {
    this.currentUser = this.authService.getCurrentUser();
    this.loadChatContacts();
    this.loadFollowing();

    // Listen for real-time messages via WebSocket
    this.chatService.messages$.subscribe({
      next: (message: ChatMessage) => {
        console.log('Real-time message received in component:', message);

        // Find if this message belongs to any of our loaded conversations
        const partnerUsername = message.senderUsername.toLowerCase() === this.currentUser?.username?.toLowerCase()
          ? message.receiverUsername
          : message.senderUsername;

        const chatKey = partnerUsername.toLowerCase();

        // Initialize if doesn't exist
        if (!this.messages[chatKey]) {
          this.messages[chatKey] = [];
        }

        // Avoid duplicate messages (e.g., if we sent it and already added it locally)
        const isDuplicate = this.messages[chatKey].some(m =>
          m.id === message.id ||
          (m.timestamp === message.timestamp && m.content === message.content && m.senderUsername === message.senderUsername)
        );

        if (!isDuplicate) {
          this.messages[chatKey].push(message);

          // If this is the currently selected chat, mark it as read
          if (this.selectedChat?.toLowerCase() === chatKey) {
            this.chatService.markAsRead(chatKey).subscribe();
          }
        }

        // Update contacts list if it's a new contact
        if (!this.contacts.some(c => c.toLowerCase() === chatKey)) {
          this.contacts.unshift(partnerUsername);
        }
      }
    });
  }

  loadChatContacts() {
    this.chatService.getChatContacts().subscribe({
      next: (contacts) => {
        this.contacts = contacts;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Error loading chat contacts:', error);
        this.isLoading = false;
      }
    });
  }

  loadFollowing() {
    if (this.currentUser?.username) {
      this.profileService.getFollowing(this.currentUser.username).subscribe({
        next: (following) => {
          this.followingList = following;
        },
        error: (error) => {
          console.error('Error loading following:', error);
        }
      });
    }
  }

  onSearchInput() {
    if (!this.searchQuery.trim()) {
      this.searchResults = [];
      return;
    }

    this.searchResults = this.followingList.filter(user =>
      user.username.toLowerCase().includes(this.searchQuery.toLowerCase())
    );
  }

  startChat(user: any) {
    this.selectedChat = user.username;
    this.searchQuery = '';
    this.searchResults = [];
    this.loadConversation(user.username);
    this.chatService.reportPresence(user.username).subscribe();
    if (!this.contacts.some(c => c.toLowerCase() === user.username.toLowerCase())) {
      this.contacts.unshift(user.username);
    }
  }

  selectChat(contact: string) {
    this.selectedChat = contact;
    this.loadConversation(contact);
    this.chatService.reportPresence(contact).subscribe();
  }

  loadConversation(username: string) {
    const chatKey = username.toLowerCase();
    this.chatService.getConversation(username).subscribe({
      next: (messages) => {
        this.messages[chatKey] = messages;
        // Mark messages as read
        this.chatService.markAsRead(username).subscribe();
      },
      error: (error) => {
        console.error('Error loading conversation:', error);
        this.messages[chatKey] = [];
      }
    });
  }

  sendMessage() {
    if (this.newMessage.trim() && this.selectedChat) {
      const currentChat = this.selectedChat;
      const chatKey = currentChat.toLowerCase();

      this.chatService.sendMessage(currentChat, this.newMessage.trim()).subscribe({
        next: (message) => {
          if (!this.messages[chatKey]) {
            this.messages[chatKey] = [];
          }
          // The WebSocket receiver will also get this message if broadcasted, 
          // but we add it here for immediate feedback. Duplicate check in ngOnInit handles the rest.
          const isDuplicate = this.messages[chatKey].some(m => m.id === message.id);
          if (!isDuplicate) {
            this.messages[chatKey].push(message);
          }
          this.newMessage = '';
        },
        error: (error) => {
          console.error('Error sending message:', error);
        }
      });
    }
  }

  backToContacts() {
    this.selectedChat = null;
    this.chatService.reportPresence(null).subscribe();
  }
}