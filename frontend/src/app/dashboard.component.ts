import { Component, OnInit, HostListener, NgZone, ViewChild, ElementRef, AfterViewChecked, ChangeDetectorRef } from '@angular/core';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ThemeService } from './core/services/theme.service';
import { FeedService, Post } from './core/services/feed.service';
import { AuthService } from './core/services/auth.service';
import { ProfileService, User } from './core/services/profile.service';
import { PostService } from './core/services/post.service';
import { ChatService, ChatMessage } from './core/services/chat.service';
import { NotificationService, Notification } from './core/services/notification.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [RouterModule, FormsModule, CommonModule],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit, AfterViewChecked {
  @ViewChild('chatMessagesContainer') private chatMessagesContainer!: ElementRef;
  originalUsername = '';
  activeTab = 'feed';
  feedType = 'universal';
  activeFeedType = 'universal';
  currentPage = 0;
  hasMorePosts = true;
  isLoading = false;
  isDarkTheme = false;
  isEditingProfile = false;
  editBio = '';
  selectedProfilePicture: File | null = null;
  profileName = '';
  profileUsername = '';
  currentUser: any = null;
  userProfile: User | null = null;
  followersCount = 0;
  followingCount = 0;
  userPostsData: any[] = [];
  newPostContent = '';
  posts: any[] = [];

  selectedFile: File | null = null;
  selectedFileType = '';
  selectedFilePreview: string | null = null;
  showComments: { [key: number]: boolean } = {};
  newComment = '';
  selectedPostId: number | null = null;
  replyingTo: { postId: string, commentId: number } | null = null;
  replyContent = '';
  postVisibility = 'public';

  selectedChat: string | null = null;
  newMessage = '';
  contacts: string[] = [];
  messages: { [key: string]: any[] } = {};
  chatSearchQuery = '';
  chatSearchResults: any[] = [];
  unreadCounts: { [key: string]: number } = {};
  Object = Object;

  unreadChatCount = 0;
  unreadNotificationCount = 0;

  constructor(
    private themeService: ThemeService,
    private feedService: FeedService,
    private authService: AuthService,
    private profileService: ProfileService,
    private postService: PostService,
    private chatService: ChatService,
    private notificationService: NotificationService,
    private http: HttpClient,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.themeService.isDarkTheme$.subscribe(isDark => {
      this.isDarkTheme = isDark;
    });

    this.currentUser = this.authService.getCurrentUser();
    if (this.currentUser) {
      this.profileName = this.currentUser.username;
      this.profileUsername = this.currentUser.username;
      this.originalUsername = this.currentUser.username; // Store original username
      this.loadUserProfile();
      this.refreshUnreadCounts();
      // Reduce frequency to prevent spam
      setInterval(() => this.refreshUnreadCounts(), 30000);

      // Subscribe to incoming WebSocket messages
      this.chatService.messages$.subscribe(message => {
        console.log('📨 Dashboard received WebSocket message:', message);
        this.handleIncomingMessage(message);
      });
      
      // Subscribe to comment updates
      this.postService.commentUpdates.subscribe((update: any) => {
        console.log('💬 Comment update received:', update);
        this.handleCommentUpdate(update);
      });
      
      // Check WebSocket connection status
      this.chatService.connectionStatus$.subscribe(connected => {
        console.log('🔌 WebSocket connection status:', connected);
      });
    }

    if (this.activeTab === 'feed') {
      this.loadFeeds();
      this.loadSuggestedUsers();
    }
  }

  private isRefreshing = false;

  refreshUnreadCounts() {
    if (this.isRefreshing) return;
    this.isRefreshing = true;

    // Only refresh notification count
    this.notificationService.getUnreadCount().subscribe({
      next: (count) => {
        this.unreadNotificationCount = count;
        this.isRefreshing = false;
      },
      error: () => {
        this.unreadNotificationCount = 0;
        this.isRefreshing = false;
      }
    });

    // Refresh chat counts less frequently
    this.chatService.getTotalUnreadCount().subscribe({
      next: (count) => this.unreadChatCount = count,
      error: () => this.unreadChatCount = 0
    });
  }
  loadFeeds() {
    this.isLoading = true;
    this.postService.getPosts(0, 10).subscribe({
      next: (response) => {
        let posts = response.content || [];
        this.currentPage = response.number || 0;
        this.hasMorePosts = (response.number || 0) < (response.totalPages || 0) - 1;

        // Hydrate posts with user details
        const authorNames = [...new Set(posts.map((p: any) => typeof p.author === 'string' ? p.author : p.author.username))];
        if (authorNames.length > 0) {
          this.profileService.fetchUsersByUsernames(authorNames as string[]).subscribe({
            next: (users) => {
              const userMap = new Map(users.map(u => [u.username, u]));
              posts.forEach((post: any) => {
                const username = typeof post.author === 'string' ? post.author : post.author.username;
                const user = userMap.get(username);
                if (user) {
                  post.author = user;
                }
              });
              this.posts = posts;
              this.isLoading = false;
            },
            error: () => {
              this.posts = posts;
              this.isLoading = false;
            }
          });
        } else {
          this.posts = posts;
          this.isLoading = false;
        }
      },
      error: (error) => {
        this.posts = [];
        this.isLoading = false;
      }
    });
  }

  switchFeedType(type: string) {
    this.feedType = type;
    this.loadFeeds();
  }

  switchFeed(feedType: string) {
    this.activeFeedType = feedType;
    this.feedType = feedType;
    this.currentPage = 0;
    this.posts = [];
    this.loadFeedsByType(feedType);

    if (feedType === 'followers') {
      // this.loadFollowing(); // Removed as requested
    }
    if (feedType === 'my-followers') {
      // this.loadFollowers(); // Removed as requested
    }
  }



  loadFeedsByType(feedType: string) {
    this.isLoading = true;
    this.postService.getPosts(0, 10, feedType).subscribe({
      next: (response) => {
        let posts = response.content || [];
        this.currentPage = response.number || 0;
        this.hasMorePosts = (response.number || 0) < (response.totalPages || 0) - 1;

        // Hydrate posts with user details
        const authorNames = [...new Set(posts.map((p: any) => typeof p.author === 'string' ? p.author : p.author.username))];
        if (authorNames.length > 0) {
          this.profileService.fetchUsersByUsernames(authorNames as string[]).subscribe({
            next: (users) => {
              const userMap = new Map(users.map(u => [u.username, u]));
              posts.forEach((post: any) => {
                const username = typeof post.author === 'string' ? post.author : post.author.username;
                const user = userMap.get(username);
                if (user) {
                  post.author = user; // Replace with full user object
                }
              });
              this.posts = posts;
              this.isLoading = false;
            },
            error: () => {
              this.posts = posts;
              this.isLoading = false;
            }
          });
        } else {
          this.posts = posts;
          this.isLoading = false;
        }
      },
      error: (error) => {
        this.posts = [];
        this.isLoading = false;
      }
    });
  }

  loadMorePosts() {
    if (this.isLoading || !this.hasMorePosts || this.feedType === 'universal') return;

    this.isLoading = true;
    const followingNames = this.followingList.map(f => f.username);
    const morePosts = this.feedService.loadMorePosts(followingNames);

    if (morePosts.length > 0) {
      this.posts = [...this.posts, ...morePosts];
    } else {
      this.hasMorePosts = false;
    }

    this.isLoading = false;
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
    setTimeout(() => {
      if (tab === 'feed') {
        this.showSuggestions = true;
        this.loadFeeds();
      } else if (tab === 'profile' && this.profileUsername === this.currentUser?.username) {
        this.loadUserProfile();
      } else if (tab === 'notifications') {
        this.loadNotifications();
        this.notificationService.markAllAsRead().subscribe({
          next: () => this.unreadNotificationCount = 0,
          error: (err) => console.error('Error marking notifications as read:', err)
        });
      } else if (tab === 'chat') {
        if (this.followingList.length === 0) this.loadFollowing();
        this.loadChatContacts();
        setTimeout(() => {
          // Only refresh chat-specific counts when in chat tab
          this.contacts.forEach(contact => {
            this.chatService.getUnreadCount(contact).subscribe({
              next: (count) => this.unreadCounts[contact] = count,
              error: () => this.unreadCounts[contact] = 0
            });
          });
        }, 500);
      }
    }, 0);
  }

  toggleTheme() {
    this.themeService.toggleTheme();
  }

  editProfile() {
    this.isEditingProfile = true;
    this.editBio = this.userProfile?.bio || '';
  }

  saveProfile() {
    if (this.selectedProfilePicture) {
      // Use FormData for file upload
      const formData = new FormData();
      formData.append('profilePicture', this.selectedProfilePicture);
      if (this.editBio !== (this.userProfile?.bio || '')) {
        formData.append('bio', this.editBio);
      }
      this.updateProfileWithFile(formData);
    } else if (this.editBio !== (this.userProfile?.bio || '')) {
      // Only bio update
      const updates = { bio: this.editBio };
      this.updateProfile(updates);
    } else {
      this.isEditingProfile = false;
    }
  }

  updateProfile(updates: any) {
    this.profileService.updateProfile(updates).subscribe({
      next: (updatedUser) => {
        this.loadUserProfile(); // Reload profile data
        this.isEditingProfile = false;
        this.selectedProfilePicture = null;
      },
      error: (error) => {
        console.error('Error updating profile:', error);
      }
    });
  }

  updateProfileWithFile(formData: FormData) {
    this.profileService.updateProfileWithFile(formData).subscribe({
      next: (updatedUser) => {
        this.loadUserProfile(); // Reload profile data
        this.isEditingProfile = false;
        this.selectedProfilePicture = null;
      },
      error: (error) => {
        console.error('Error updating profile with file:', error);
        // Fallback to just bio update if file upload fails
        if (this.editBio !== (this.userProfile?.bio || '')) {
          const updates = { bio: this.editBio };
          this.updateProfile(updates);
        } else {
          this.isEditingProfile = false;
        }
      }
    });
  }

  cancelEdit() {
    this.isEditingProfile = false;
    this.editBio = '';
    this.selectedProfilePicture = null;
  }

  onProfilePictureSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      this.selectedProfilePicture = file;
    }
  }

  createPost() {
    if (this.newPostContent.trim()) {
      // Combine content with hashtags and location
      let finalContent = this.newPostContent;

      // Add hashtags to content if provided
      if (this.hashtagInput.trim()) {
        const hashtags = this.hashtagInput.split(',').map(tag => tag.trim()).filter(tag => tag);
        const hashtagString = hashtags.map(tag => tag.startsWith('#') ? tag : `#${tag}`).join(' ');
        finalContent += ' ' + hashtagString;
      }

      // Add location to content if provided
      if (this.locationTag.trim()) {
        finalContent += ` 📍 ${this.locationTag}`;
      }

      // Add poll options to content if provided
      if (this.showPollCreation && this.pollOptions.some(option => option.trim())) {
        const validOptions = this.pollOptions.filter(option => option.trim());
        if (validOptions.length >= 2) {
          finalContent += '\n\n📊 Poll:';
          validOptions.forEach((option, index) => {
            finalContent += `\n${index + 1}. ${option}`;
          });
        }
      }

      if (this.selectedFile) {
        const formData = new FormData();
        formData.append('content', finalContent);
        formData.append('file', this.selectedFile);

        this.postService.createPostWithFile(formData).subscribe({
          next: (response) => {
            console.log('Post created with response:', response);
            const newPost = {
              id: response.id,
              content: response.content || finalContent,
              author: { username: response.author || this.currentUser.username },
              likesCount: response.likesCount || 0,
              commentsCount: response.commentsCount || 0,
              sharesCount: response.sharesCount || 0,
              createdDate: response.createdDate || new Date().toISOString(),
              imageUrl: response.imageUrl || this.selectedFilePreview
            };
            this.posts.unshift(newPost);
            this.resetPostForm();
          },
          error: (error) => {
            console.error('Error creating post with file:', error);
            alert('Failed to create post with file. Please try again.');
          }
        });
      } else {
        const postData = {
          content: finalContent,
          imageUrl: ''
        };

        this.postService.createPost(postData).subscribe({
          next: (response) => {
            console.log('Post created with response:', response);
            const newPost = {
              id: response.id,
              content: response.content || finalContent,
              author: { username: response.author || this.currentUser.username },
              likesCount: response.likesCount || 0,
              commentsCount: response.commentsCount || 0,
              sharesCount: response.sharesCount || 0,
              createdDate: response.createdDate || new Date().toISOString()
            };
            this.posts.unshift(newPost);
            this.resetPostForm();
          },
          error: (error) => {
            console.error('Error creating post:', error);
            alert('Failed to create post. Please try again.');
          }
        });
      }
    }
  }

  resetPostForm() {
    this.newPostContent = '';
    this.hashtagInput = '';
    this.selectedFile = null;
    this.selectedFileType = '';
    this.selectedFilePreview = null;
    this.postVisibility = 'public';
    this.showPollCreation = false;
    this.showLocationTag = false;
    this.pollOptions = ['', ''];
    this.locationTag = '';
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
    this.activeTab = 'feed';
  }

  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      this.selectedFile = file;
      if (file.type.startsWith('image/')) {
        this.selectedFileType = 'image';
      } else if (file.type.startsWith('video/')) {
        this.selectedFileType = 'video';
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        this.selectedFilePreview = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  }

  likePost(post: any) {
    this.postService.toggleLike(post.id).subscribe({
      next: (response) => {
        post.likesCount = response.likesCount;
        post.isLiked = response.isLiked;
      },
      error: (error) => {
        console.error('Error liking post:', error);
      }
    });
  }

  commentPost(post: any) {
    this.showComments[post.id] = !this.showComments[post.id];
    if (!post.commentsList) {
      post.commentsList = [];
    }
    if (this.showComments[post.id]) {
      this.postService.getComments(post.id).subscribe({
        next: (comments) => {
          post.commentsList = comments;
        },
        error: (error) => {
          console.error('Error loading comments:', error);
        }
      });
    }
  }

  sharePost(post: any) {
    const shareData = {
      title: 'RevHub Post',
      text: `Check out this post by ${post.author.username}: ${post.content}`,
      url: window.location.href
    };

    if (navigator.share) {
      navigator.share(shareData).then(() => {
        this.postService.sharePost(post.id).subscribe({
          next: (response) => {
            post.sharesCount = response.sharesCount;
          },
          error: (error) => {
            // Handle error
          }
        });
      }).catch((error) => {
        // Handle error
      });
    } else {
      // Fallback for browsers that don't support Web Share API
      const text = `Check out this post by ${post.author.username}: ${post.content}`;
      const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(whatsappUrl, '_blank');

      this.postService.sharePost(post.id).subscribe({
        next: (response) => {
          post.sharesCount = response.sharesCount;
        },
        error: (error) => {
          console.error('Error updating share count:', error);
        }
      });
    }
  }

  fallbackShare(post: any) {
    const text = `Check out this post by ${post.author}: ${post.content}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
    post.shares += 1;
  }

  formatPostContent(content: string): string {
    return content
      .replace(/#(\w+)/g, '<span class="hashtag">#$1</span>')
      .replace(/@(\w+)/g, '<span class="mention">@$1</span>');
  }

  addComment(post: any) {
    if (this.newComment.trim()) {
      this.postService.addComment(post.id, this.newComment).subscribe({
        next: (response) => {
          if (!post.commentsList) {
            post.commentsList = [];
          }
          post.commentsList.push(response);
          post.commentsCount = post.commentsList.length;
          this.newComment = '';
        },
        error: (error) => {
          // Handle error
        }
      });
    }
  }

  deleteComment(post: any, commentId: number) {
    this.commentToDelete = { post, commentId, isReply: false };
    this.showDeleteCommentConfirm = true;
  }

  deleteReply(post: any, commentId: number, replyId: number) {
    this.commentToDelete = { post, commentId, isReply: true, replyId };
    this.showDeleteCommentConfirm = true;
  }

  confirmDeleteComment() {
    if (this.commentToDelete) {
      const { post, commentId, isReply, replyId } = this.commentToDelete;

      if (isReply && replyId) {
        const comment = post.commentsList.find((c: any) => c.id === commentId);
        if (comment && comment.replies) {
          comment.replies = comment.replies.filter((r: any) => r.id !== replyId);
        }
        this.showDeleteCommentConfirm = false;
        this.commentToDelete = null;
      } else {
        // Remove from UI immediately
        post.commentsList = post.commentsList.filter((c: any) => c.id != commentId);
        post.commentsCount = post.commentsList.length;
        this.showDeleteCommentConfirm = false;
        this.commentToDelete = null;

        // Call backend (ignore any errors)
        this.postService.deleteComment(post.id, commentId).subscribe({
          next: () => { },
          error: () => { }
        });
      }
    }
  }

  cancelDeleteComment() {
    this.showDeleteCommentConfirm = false;
    this.commentToDelete = null;
  }

  canDeleteComment(comment: any, post: any): boolean {
    const commentAuthor = comment.author?.username || comment.author;
    const postAuthor = post.author?.username || post.author;
    const currentUsername = this.currentUser?.username;

    return commentAuthor === currentUsername || postAuthor === currentUsername;
  }


  replyToComment(post: any, comment: any) {
    this.replyingTo = { postId: post.id, commentId: comment.id };
  }

  addReply(post: any, parentComment: any) {
    if (this.replyContent.trim()) {
      this.postService.addReply(post.id, parentComment.id, this.replyContent).subscribe({
        next: (reply) => {
          if (!parentComment.replies) {
            parentComment.replies = [];
          }
          parentComment.replies.push(reply);
          this.replyContent = '';
          this.replyingTo = null;
        },
        error: (err) => console.error('Error adding reply', err)
      });
    }
  }

  cancelReply() {
    this.replyingTo = null;
    this.replyContent = '';
  }



  followUser(user: any) {
    this.profileService.followUser(user.username).subscribe({
      next: (response) => {
        console.log('Follow success:', response?.message || 'Success');
        if (response?.message?.includes('request sent')) {
          user.followStatus = 'PENDING';
        } else {
          user.followStatus = 'ACCEPTED';
        }
        this.loadUserProfile();
        // Refresh feeds to update follower counts
        this.loadFeeds();
        // Remove user from suggestions after showing status change
        setTimeout(() => {
          this.suggestedUsers = this.suggestedUsers.filter(u => u.username !== user.username);
        }, 1000);
      },
      error: (error) => {
        console.error('Error following user:', error);
      }
    });
  }

  cancelFollowRequest(user: any) {
    this.profileService.cancelFollowRequest(user.username).subscribe({
      next: (response) => {
        console.log(response?.message || 'Request cancelled');
        user.followStatus = 'NOT_FOLLOWING';
        this.loadUserProfile();
        // Update suggested users follow status
        this.updateSuggestedUserStatus(user.username, 'NOT_FOLLOWING');
      },
      error: (error) => {
        console.error('Error cancelling follow request:', error);
        // Fallback: still update UI to prevent stuck state
        user.followStatus = 'NOT_FOLLOWING';
        this.updateSuggestedUserStatus(user.username, 'NOT_FOLLOWING');
      }
    });
  }

  followFromList(user: any) {
    this.profileService.followUser(user.username).subscribe({
      next: (response) => {
        console.log(response?.message || 'Success');
        user.followStatus = 'ACCEPTED';
        this.loadUserProfile();
      },
      error: (error) => {
        console.error('Error following user:', error);
      }
    });
  }

  unfollowUser(user: any) {
    console.log('Attempting to unfollow user:', user.username);
    this.profileService.unfollowUser(user.username).subscribe({
      next: (response) => {
        console.log('Unfollow success:', response?.message || 'Success');
        user.followStatus = 'NOT_FOLLOWING';
        // Remove from following list immediately
        this.followingList = this.followingList.filter(u => u.username !== user.username);
        this.followingCount = Math.max(0, this.followingCount - 1);
        this.loadUserProfile();
        // Refresh following list if currently displayed
        if (this.showFollowingList) {
          this.loadFollowing();
        }
        // Update suggested users follow status
        this.updateSuggestedUserStatus(user.username, 'NOT_FOLLOWING');
        // Refresh feeds to update follower counts
        this.loadFeeds();
      },
      error: (error) => {
        console.error('Error unfollowing user:', error);
      }
    });
  }

  isFollowing(user: any): boolean {
    return user.followStatus === 'ACCEPTED';
  }

  closeSuggestions() {
    this.showSuggestions = false;
  }

  selectChat(contact: string) {
    this.selectedChat = contact;
    this.loadConversation(contact);
    // Mark messages as read and reset unread count
    this.chatService.markAsRead(contact).subscribe();
    this.unreadCounts[contact] = 0;
    // Report active chat to notification service
    this.chatService.reportPresence(contact).subscribe();
    // Update total unread count
    this.refreshUnreadCounts();
  }

  loadConversation(username: string) {
    console.log('Loading conversation with:', username);
    this.chatService.getConversation(username).subscribe({
      next: (messages) => {
        this.messages[username] = messages.map(msg => ({
          sender: msg.senderUsername,
          content: msg.content,
          timestamp: new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          messageType: msg.senderUsername === this.profileUsername ? 'sent' : 'received'
        }));
        console.log('Loaded conversation with', username, ':', messages.length, 'messages');
      },
      error: (error) => {
        console.error('Error loading conversation:', error);
        this.messages[username] = [];
      }
    });
  }

  sendMessage() {
    if (this.newMessage.trim() && this.selectedChat) {
      const messageContent = this.newMessage.trim();
      console.log('🚀 Sending message:', messageContent, 'to:', this.selectedChat);
      
      this.newMessage = '';

      // Send via HTTP - WebSocket will handle displaying the message
      this.chatService.sendMessage(this.selectedChat, messageContent).subscribe({
        next: (response) => {
          console.log('✅ Message sent via HTTP:', response);
        },
        error: (error) => {
          console.error('❌ Error sending message:', error);
        }
      });
    }
  }

  backToContacts() {
    this.selectedChat = null;
  }

  get userPosts() {
    return this.userPostsData.length > 0 ? this.userPostsData : this.posts.filter(post => post.author === this.profileName);
  }

  searchQuery = '';
  searchResults: any[] = [];
  isSearching = false;
  searchActiveTab = 'users';
  selectedSearchUser: string | null = null;
  showFollowersList = false;
  showFollowingList = false;
  followersList: User[] = [];
  followingList: User[] = [];
  suggestedUsers: any[] = [];
  showSuggestions = true;
  showDeleteConfirm = false;
  postToDelete: any = null;
  showDeleteCommentConfirm = false;
  commentToDelete: { post: any, commentId: number, isReply: boolean, replyId?: number } | null = null;
  notifications: Notification[] = [];


  confirmDeletePost() {
    if (this.postToDelete) {
      this.postService.deletePost(this.postToDelete.id).subscribe({
        next: () => {
          this.posts = this.posts.filter(p => p.id !== this.postToDelete.id);
          this.userPostsData = this.userPostsData.filter(p => p.id !== this.postToDelete.id);
          this.showDeleteConfirm = false;
          this.postToDelete = null;
        },
        error: (error) => {
          console.error('Error deleting post:', error);
          this.showDeleteConfirm = false;
        }
      });
    }
  }

  cancelDeletePost() {
    this.showDeleteConfirm = false;
    this.postToDelete = null;
  }

  startEditingPost(post: any) {
    this.editingPostId = post.id;
    this.editedContent = post.content;
  }

  cancelEditingPost() {
    this.editingPostId = null;
    this.editedContent = '';
  }

  saveEditedPost(post: any) {
    if (this.editedContent.trim() !== '') {
      const updateData = { content: this.editedContent };
      this.postService.updatePost(post.id, updateData).subscribe({
        next: (updatedPost) => {
          post.content = updatedPost.content; // Update local state
          this.editingPostId = null;
          this.editedContent = '';
        },
        error: (err) => {
          console.error('Error updating post', err);
        }
      });
    }
  }

  canModifyPost(post: any): boolean {
    return post.author.username === this.currentUser?.username || post.author === this.currentUser?.username;
  }

  askToDeletePost(post: any) {
    this.postToDelete = post;
    this.showDeleteConfirm = true;
  }

  editingPostId: string | null = null;
  editedContent = '';


  loadUserProfile() {
    if (this.currentUser?.username) {
      this.profileService.getProfile(this.currentUser.username).subscribe({
        next: (profile) => {
          this.userProfile = profile;
        },
        error: (error) => {
          console.error('Error loading user profile:', error);
          // Don't redirect, just set empty profile
          this.userProfile = {
            id: 0,
            username: this.currentUser.username,
            email: this.currentUser.email,
            bio: '',
            profilePicture: '',
            isPrivate: false,
            followersCount: 0,
            followingCount: 0,
            createdDate: new Date().toISOString()
          };
        }
      });

      // Load follow stats from follow service
      this.http.get<any>(`/api/follow/${this.currentUser.username}/stats`).subscribe({
        next: (stats) => {
          console.log('Follow stats loaded:', stats);
          this.followersCount = stats.followersCount || 0;
          this.followingCount = stats.followingCount || 0;
        },
        error: (error) => {
          console.error('Error loading follow stats:', error);
          this.followersCount = 0;
          this.followingCount = 0;
        }
      });

      // Load user posts using search for consistency
      this.postService.getUserPostsFromSearch(this.currentUser.username).subscribe({
        next: (posts) => {
          this.userPostsData = posts;
          console.log(`Loaded ${posts.length} posts for current user via search`);
        },
        error: (error) => {
          // Fallback to direct endpoint
          this.postService.getUserPosts(this.currentUser.username).subscribe({
            next: (posts) => {
              this.userPostsData = posts;
              console.log(`Loaded ${posts.length} posts for current user via direct endpoint`);
            },
            error: () => {
              this.userPostsData = [];
            }
          });
        }
      });
    }
  }

  onSearchInput() {
    if (!this.searchQuery.trim()) {
      this.searchResults = [];
      this.selectedSearchUser = null;
      return;
    }

    this.isSearching = true;
    this.performSearch();
  }

  performSearch() {
    const query = this.searchQuery.trim();
    if (!query) return;

    this.isSearching = true;

    // Search both users and posts
    Promise.all([
      this.profileService.searchUsers(query).toPromise().catch(() => []),
      this.postService.searchPosts(query).toPromise().catch(() => [])
    ]).then(([users, postsResponse]) => {
      // Handle posts response - it might be a PageResponse object
      let posts: any[] = [];
      if (Array.isArray(postsResponse)) {
        posts = postsResponse;
      } else if (postsResponse && (postsResponse as any).content && Array.isArray((postsResponse as any).content)) {
        posts = (postsResponse as any).content;
      }

      this.searchResults = [
        ...(users || []).map((user: any) => ({ ...user, type: 'user' })),
        ...posts.map((post: any) => ({ ...post, type: 'post' }))
      ];
      this.isSearching = false;
      console.log('Search results:', this.searchResults);
    }).catch(error => {
      console.error('Search error:', error);
      this.searchResults = [];
      this.isSearching = false;
    });
  }

  deletePost(post: any) {
    this.posts = this.posts.filter(p => p.id !== post.id);
    this.feedService.deletePost(post.id);
  }

  canDeletePost(post: any): boolean {
    return post.author === this.currentUser?.username ||
      (post.author && post.author.username === this.currentUser?.username);
  }

  editingPost: any = null;
  editPostContent = '';

  editPost(post: any) {
    this.editingPost = post;
    this.editPostContent = post.content;
  }

  saveEditPost() {
    if (this.editPostContent.trim() && this.editingPost) {
      const postData = { content: this.editPostContent };
      this.postService.updatePost(this.editingPost.id, postData).subscribe({
        next: (response) => {
          this.editingPost.content = response.content;
          this.cancelEditPost();
        },
        error: (error) => {
          console.error('Error updating post:', error);
          alert('Failed to update post. Please try again.');
        }
      });
    }
  }

  cancelEditPost() {
    this.editingPost = null;
    this.editPostContent = '';
  }

  get postsCount() {
    return this.userPosts.length;
  }

  deleteUserPost(post: any) {
    this.postToDelete = post;
    this.showDeleteConfirm = true;
  }

  confirmDelete() {
    if (this.postToDelete) {
      const postId = this.postToDelete.id;

      this.postService.deletePost(postId).subscribe({
        next: () => {
          // Remove from UI after successful deletion
          this.userPostsData = this.userPostsData.filter(p => p.id !== postId);
          this.posts = this.posts.filter(p => p.id !== postId);
          this.showDeleteConfirm = false;
          this.postToDelete = null;
        },
        error: (error) => {
          console.error('Error deleting post:', error);
          alert('Failed to delete post. Please try again.');
          this.showDeleteConfirm = false;
          this.postToDelete = null;
        }
      });
    }
  }

  cancelDelete() {
    this.showDeleteConfirm = false;
    this.postToDelete = null;
  }

  showFollowers() {
    this.showFollowersList = true;
    this.showFollowingList = false;
    this.loadFollowers();
  }

  showFollowing() {
    this.showFollowingList = true;
    this.showFollowersList = false;
    this.loadFollowing();
  }

  loadFollowers() {
    if (this.currentUser?.username) {
      console.log('Loading followers for user:', this.currentUser.username);
      this.profileService.getFollowers(this.currentUser.username).subscribe({
        next: (followers) => {
          console.log('Followers loaded successfully:', followers);
          this.followersList = followers;
        },
        error: (error) => {
          console.error('Error loading followers:', error);
          this.followersList = [];
        }
      });
    } else {
      console.log('No current user found for loading followers');
    }
  }

  loadFollowing() {
    if (this.currentUser?.username) {
      console.log('Loading following for user:', this.currentUser.username);
      this.profileService.getFollowing(this.currentUser.username).subscribe({
        next: (following) => {
          console.log('Following loaded successfully:', following);
          this.followingList = following;
        },
        error: (error) => {
          console.error('Error loading following:', error);
          this.followingList = [];
        }
      });
    } else {
      console.log('No current user found for loading following');
    }
  }

  hideUserLists() {
    this.showFollowersList = false;
    this.showFollowingList = false;
  }

  togglePrivacy() {
    if (this.userProfile) {
      const newPrivacySetting = !this.userProfile.isPrivate;
      this.profileService.updateProfile({ isPrivate: newPrivacySetting.toString() }).subscribe({
        next: (updatedUser) => {
          if (this.userProfile) {
            this.userProfile.isPrivate = newPrivacySetting;
          }
        },
        error: (error) => {
          console.error('Error updating privacy setting:', error);
        }
      });
    }
  }

  checkForMentions(content: string) {
    const mentionRegex = /@(\w+)/g;
    const mentions = content.match(mentionRegex);
    if (mentions) {
      // TODO: Implement mention notifications via backend API
      console.log('Mentions found:', mentions);
    }
  }

  loadNotifications() {
    console.log('🔔 Loading notifications for user:', this.currentUser?.username);
    console.log('🔔 Current user object:', this.currentUser);
    console.log('🔔 Auth service current user:', this.authService.getCurrentUser());
    console.log('🔔 Auth token:', this.authService.getToken());

    if (!this.currentUser) {
      console.error('❌ No current user found for loading notifications');
      return;
    }

    this.notificationService.getNotifications().subscribe({
      next: (notifications) => {
        console.log('✅ Notifications loaded successfully:', notifications.length, 'notifications');
        console.log('📋 Notifications list:', notifications);
        this.notifications = notifications;

        // Load unread count
        this.notificationService.getUnreadCount().subscribe({
          next: (count) => {
            console.log('📊 Unread notification count loaded:', count);
            this.unreadNotificationCount = count;
          },
          error: (error) => {
            console.error('❌ Error loading unread notification count:', error);
            this.unreadNotificationCount = 0;
          }
        });
      },
      error: (error) => {
        console.error('❌ Error loading notifications:', error);
        console.error('❌ Error details:', error.error);
        console.error('❌ Status:', error.status);
        console.error('❌ URL:', error.url);
        this.notifications = [];
        this.unreadNotificationCount = 0;
      }
    });
  }

  markNotificationAsRead(notification: Notification) {
    if (!notification.readStatus) {
      this.notificationService.markAsRead(notification.id).subscribe({
        next: () => {
          notification.readStatus = true;
          this.unreadNotificationCount = Math.max(0, this.unreadNotificationCount - 1);
        },
        error: (error) => {
          console.error('Error marking notification as read:', error);
        }
      });
    }
  }

  acceptFollowRequest(notification: Notification) {
    if (notification.followRequestId) {
      this.notificationService.acceptFollowRequest(notification.followRequestId).subscribe({
        next: () => {
          console.log('Follow request accepted successfully');
          // Remove notification from list immediately
          this.notifications = this.notifications.filter(n => n.id !== notification.id);
          this.unreadNotificationCount = Math.max(0, this.unreadNotificationCount - 1);
          // Add delay to ensure backend processing is complete
          setTimeout(() => {
            this.loadUserProfile();
            this.loadSuggestedUsers();
            if (this.showFollowersList) {
              this.loadFollowers();
            }
          }, 500);
        },
        error: (error) => {
          console.error('Error accepting follow request:', error);
        }
      });
    }
  }

  rejectFollowRequest(notification: Notification) {
    if (notification.followRequestId) {
      this.notificationService.rejectFollowRequest(notification.followRequestId).subscribe({
        next: () => {
          console.log('Follow request rejected successfully');
          // Remove notification from list immediately
          this.notifications = this.notifications.filter(n => n.id !== notification.id);
          this.unreadNotificationCount = Math.max(0, this.unreadNotificationCount - 1);
          this.loadUserProfile();
        },
        error: (error) => {
          console.error('Error rejecting follow request:', error);
        }
      });
    }
  }

  loadSuggestedUsers() {
    this.profileService.getSuggestions().subscribe({
      next: (users) => {
        const filteredUsers = users.filter(user => 
          user.username !== this.currentUser?.username && 
          user.username !== this.profileUsername
        );
        
        const usersWithStatus: any[] = [];
        let processedCount = 0;

        if (filteredUsers.length === 0) {
          this.suggestedUsers = [];
          this.showSuggestions = false;
          return;
        }

        filteredUsers.forEach(user => {
          this.profileService.getFollowStatus(user.username).subscribe({
            next: (response: any) => {
              const isFollowing = typeof response === 'boolean' ? response : (response.status === 'ACCEPTED' || response.status === 'FOLLOWING');
              processedCount++;

              if (!isFollowing) {
                user.followStatus = 'NOT_FOLLOWING';
                usersWithStatus.push(user);
              }

              if (processedCount === filteredUsers.length) {
                this.suggestedUsers = usersWithStatus;
                this.showSuggestions = this.suggestedUsers.length > 0;
              }
            },
            error: () => {
              processedCount++;
              user.followStatus = 'NOT_FOLLOWING';
              usersWithStatus.push(user);
              if (processedCount === filteredUsers.length) {
                this.suggestedUsers = usersWithStatus;
                this.showSuggestions = this.suggestedUsers.length > 0;
              }
            }
          });
        });
      },
      error: (error) => {
        this.suggestedUsers = [];
        this.showSuggestions = false;
      }
    });
  }

  isVideo(url: string): boolean {
    if (!url) return false;
    return url.startsWith('data:video/') || url.includes('.mp4') || url.includes('.webm') || url.includes('.ogg') || url.includes('.mov') || (url.startsWith('blob:') && this.selectedFileType === 'video');
  }

  isImage(url: string): boolean {
    if (!url) return false;
    return url.startsWith('data:image/') || url.includes('.jpg') || url.includes('.jpeg') || url.includes('.png') || url.includes('.gif') || url.includes('.webp') || (url.startsWith('blob:') && this.selectedFileType === 'image');
  }

  removeFollower(follower: User) {
    console.log('Attempting to remove follower:', follower.username);
    this.http.delete(`/api/follow/${this.currentUser.username}/remove-follower/${follower.username}`).subscribe({
      next: () => {
        console.log('Follower removed successfully');
        this.followersList = this.followersList.filter(f => f.username !== follower.username);
        this.followersCount = Math.max(0, this.followersCount - 1);
        this.loadUserProfile();
      },
      error: (error) => {
        console.error('Error removing follower:', error);
      }
    });
  }

  updateSuggestedUserStatus(username: string, status: string) {
    const suggestedUser = this.suggestedUsers.find(u => u.username === username);
    if (suggestedUser) {
      suggestedUser.followStatus = status;
    }
  }

  getUserResults() {
    return this.searchResults.filter(result =>
      result.type === 'user' && result.username !== this.currentUser?.username
    );
  }

  getPostResults() {
    const allPosts = this.searchResults.filter(result => result.type === 'post');
    
    // If a specific user is selected, show only their posts
    if (this.selectedSearchUser) {
      return allPosts.filter(post => {
        const authorName = typeof post.author === 'string' ? post.author : post.author?.username;
        return authorName === this.selectedSearchUser;
      });
    }
    
    // Otherwise show all posts that match the search query
    return allPosts.filter(post => {
      const authorName = typeof post.author === 'string' ? post.author : post.author?.username;
      return authorName && authorName.toLowerCase().includes(this.searchQuery.toLowerCase());
    });
  }

  getPostResultsByUser(username: string) {
    return this.searchResults.filter(result =>
      result.type === 'post' &&
      (result.author === username ||
        (result.author && result.author.username === username))
    );
  }

  viewUserPosts(username: string) {
    // Set the selected user and switch to posts tab
    this.selectedSearchUser = username;
    this.searchActiveTab = 'posts';
  }

  setSearchTab(tab: string) {
    this.searchActiveTab = tab;
    if (tab === 'users') {
      this.selectedSearchUser = null;
    }
  }

  dismissNotification(notification: Notification) {
    this.notificationService.deleteNotification(notification.id).subscribe({
      next: () => {
        this.notifications = this.notifications.filter(n => n.id !== notification.id);
        if (!notification.readStatus) {
          this.unreadNotificationCount = Math.max(0, this.unreadNotificationCount - 1);
        }
      },
      error: (error) => {
        console.error('Error deleting notification:', error);
        // Still remove from UI even if backend fails
        this.notifications = this.notifications.filter(n => n.id !== notification.id);
        if (!notification.readStatus) {
          this.unreadNotificationCount = Math.max(0, this.unreadNotificationCount - 1);
        }
      }
    });
  }

  handleNotificationClick(notification: Notification) {
    console.log('Notification clicked:', notification);
    this.markNotificationAsRead(notification);

    if (notification.type === 'CHAT' && notification.actor) {
      console.log('Opening chat with:', notification.actor);
      this.setActiveTab('chat');
      setTimeout(() => {
        this.selectedChat = notification.actor!;
        this.loadConversation(notification.actor!);
        this.unreadCounts[notification.actor!] = 0;
        this.chatService.markAsRead(notification.actor!).subscribe();
      }, 200);
    } else if (notification.type === 'MESSAGE' && notification.fromUsername) {
      console.log('Opening chat with:', notification.fromUsername);
      this.setActiveTab('chat');
      setTimeout(() => {
        this.selectedChat = notification.fromUsername!;
        this.loadConversation(notification.fromUsername!);
        this.unreadCounts[notification.fromUsername!] = 0;
      }, 100);
    } else if (notification.type === 'FOLLOW' && notification.actor) {
      console.log('Opening profile of:', notification.actor);
      this.viewUserProfile(notification.actor);
    } else if (notification.type === 'LIKE' && notification.actor) {
      console.log('Opening profile of user who liked:', notification.actor);
      this.viewUserProfile(notification.actor);
    } else if (notification.type === 'COMMENT' && notification.actor) {
      console.log('Opening profile of user who commented:', notification.actor);
      this.viewUserProfile(notification.actor);
    } else if (notification.type === 'FOLLOW_REQUEST' && notification.actor) {
      console.log('Opening profile of user who sent request:', notification.actor);
      this.viewUserProfile(notification.actor);
    }
  }



  onChatSearchInput() {
    if (!this.chatSearchQuery.trim()) {
      this.chatSearchResults = [];
      return;
    }

    // Load lists if not already loaded
    if (this.followingList.length === 0) {
      this.loadFollowing();
    }
    if (this.followersList.length === 0) {
      this.loadFollowers();
    }

    console.log('Searching for:', this.chatSearchQuery);

    // Combine lists and remove duplicates
    const allContacts = [...this.followingList, ...this.followersList];
    const uniqueContacts = Array.from(new Map(allContacts.map(item => [item.username, item])).values());

    console.log('Searching across', uniqueContacts.length, 'contacts');

    // Search from combined list
    this.chatSearchResults = uniqueContacts.filter(user =>
      user.username.toLowerCase().includes(this.chatSearchQuery.toLowerCase()) ||
      (user.bio && user.bio.toLowerCase().includes(this.chatSearchQuery.toLowerCase()))
    );

    console.log('Search results:', this.chatSearchResults.length, 'found');
  }

  loadFollowingForChat() {
    console.log('Loading following list for chat...');
    this.loadFollowing();
    // Show a sample search to demonstrate
    setTimeout(() => {
      if (this.followingList.length > 0) {
        this.chatSearchQuery = this.followingList[0].username.substring(0, 2);
        this.onChatSearchInput();
      }
    }, 1000);
  }

  startChat(user: any) {
    this.selectedChat = user.username;
    this.chatSearchQuery = '';
    this.chatSearchResults = [];
    this.loadConversation(user.username);
    // Add to contacts if not already there
    if (!this.contacts.includes(user.username)) {
      this.contacts.unshift(user.username);
    }
  }

  loadChatContacts() {
    this.contacts = [];
    this.messages = {};
    this.unreadCounts = {};
  }

  // New methods for enhanced UI functionality
  hashtagInput = '';
  showPollCreation = false;
  showLocationTag = false;
  pollOptions = ['', ''];
  locationTag = '';

  togglePollCreation() {
    this.showPollCreation = !this.showPollCreation;
    if (this.showPollCreation) {
      this.pollOptions = ['', ''];
    }
  }

  toggleLocationTag() {
    this.showLocationTag = !this.showLocationTag;
    if (!this.showLocationTag) {
      this.locationTag = '';
    }
  }

  addPollOption() {
    if (this.pollOptions.length < 4) {
      this.pollOptions.push('');
    }
  }

  removePollOption(index: number) {
    if (this.pollOptions.length > 2) {
      this.pollOptions.splice(index, 1);
    }
  }

  updatePollOption(index: number, event: any) {
    this.pollOptions[index] = event.target.value;
  }

  trackByIndex(index: number, item: any): number {
    return index;
  }

  trackByMessage(index: number, message: any): string {
    return message.content + message.timestamp;
  }

  getMessagesForChat(chatUser: string): any[] {
    return this.messages[chatUser] || [];
  }

  removeSelectedFile() {
    this.selectedFile = null;
    this.selectedFileType = '';
    this.selectedFilePreview = null;
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  }

  clearPost() {
    this.newPostContent = '';
    this.hashtagInput = '';
    this.removeSelectedFile();
    this.showPollCreation = false;
    this.showLocationTag = false;
    this.pollOptions = ['', ''];
    this.locationTag = '';
    this.postVisibility = 'public';
  }

  getNotificationIcon(type: string): string {
    switch (type) {
      case 'FOLLOW_REQUEST': return 'fa-user-plus';
      case 'FOLLOW': return 'fa-user-check';
      case 'LIKE': return 'fa-heart';
      case 'COMMENT': return 'fa-comment';
      case 'MENTION': return 'fa-at';
      case 'MESSAGE': return 'fa-envelope';
      default: return 'fa-bell';
    }
  }

  getNotificationIconBg(type: string): string {
    switch (type) {
      case 'FOLLOW_REQUEST': return 'rgba(139, 92, 246, 0.8)';
      case 'FOLLOW': return 'rgba(16, 185, 129, 0.8)';
      case 'LIKE': return 'rgba(239, 68, 68, 0.8)';
      case 'COMMENT': return 'rgba(74, 144, 226, 0.8)';
      case 'MENTION': return 'rgba(245, 158, 11, 0.8)';
      case 'MESSAGE': return 'rgba(139, 92, 246, 0.8)';
      default: return 'rgba(107, 114, 128, 0.8)';
    }
  }

  getNotificationTitle(type: string): string {
    switch (type) {
      case 'FOLLOW_REQUEST': return 'Follow Request';
      case 'FOLLOW': return 'New Follower';
      case 'LIKE': return 'Post Liked';
      case 'COMMENT': return 'New Comment';
      case 'MENTION': return 'You were mentioned';
      case 'MESSAGE': return 'New Message';
      default: return 'Notification';
    }
  }

  getTotalLikes(): number {
    return this.userPosts.reduce((total, post) => total + (post.likesCount || 0), 0);
  }

  getTotalComments(): number {
    return this.userPosts.reduce((total, post) => total + (post.commentsCount || 0), 0);
  }

  viewPostDetails(post: any) {
    // Add the post to the main feed and switch to feed tab
    const postExists = this.posts.find(p => p.id === post.id);
    if (!postExists) {
      this.posts.unshift(post);
    }

    // Clear search and switch to feed tab
    this.searchQuery = '';
    this.searchResults = [];
    this.setActiveTab('feed');

    // Scroll to the post after a short delay
    setTimeout(() => {
      const postElement = document.querySelector(`[data-post-id="${post.id}"]`);
      if (postElement) {
        postElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  }

  viewUserProfile(username: string) {
    // Load the user's profile data
    this.profileService.getProfile(username).subscribe({
      next: (profile) => {
        this.userProfile = profile;
        this.profileName = profile.username;
        this.profileUsername = profile.username;

        // Load their stats
        this.http.get<any>(`/api/follow/${username}/stats`).subscribe({
          next: (stats) => {
            this.followersCount = stats.followersCount || 0;
            this.followingCount = stats.followingCount || 0;
          },
          error: () => {
            this.followersCount = 0;
            this.followingCount = 0;
          }
        });

        // Load their posts
        this.postService.getUserPosts(username).subscribe({
          next: (posts) => {
            this.userPostsData = posts;
          },
          error: () => {
            this.userPostsData = [];
          }
        });

        // Clear search and switch to profile tab
        this.searchQuery = '';
        this.searchResults = [];
        this.setActiveTab('profile');
      },
      error: (error) => {
        console.error('Error loading user profile:', error);
      }
    });
  }

  getTotalShares(): number {
    return this.userPosts.reduce((total, post) => total + (post.sharesCount || 0), 0);
  }

  // New profile tab functionality
  profileActiveTab = 'posts';

  setProfileTab(tab: string) {
    this.profileActiveTab = tab;
    if (tab === 'followers') {
      this.loadFollowers();
    } else if (tab === 'following') {
      this.loadFollowing();
    }
  }

  getRecentActivity(): any[] {
    const activities: any[] = [];

    this.userPosts.slice(0, 3).forEach(post => {
      activities.push({
        icon: 'fa-plus-circle',
        text: 'Posted a new update',
        date: post.createdDate
      });
    });

    return activities.sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 5);
  }

  handleIncomingMessage(message: any) {
    console.log('📨 Processing WebSocket message:', message);
    const sender = message.sender || message.senderUsername;
    const receiver = message.receiver || message.receiverUsername;
    const currentUser = this.currentUser?.username;

    console.log('👤 Current user:', currentUser, 'Sender:', sender, 'Receiver:', receiver);

    const chatPartner = sender === currentUser ? receiver : sender;
    console.log('💬 Chat partner determined:', chatPartner);

    if (!this.messages[chatPartner]) {
      this.messages[chatPartner] = [];
    }

    const newMessage = {
      sender: sender,
      content: message.content,
      timestamp: new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      messageType: sender === currentUser ? 'sent' : 'received'
    };

    console.log('✉️ Adding message to chat:', chatPartner, newMessage);
    this.messages[chatPartner].push(newMessage);
    this.messages = { ...this.messages };

    if (!this.contacts.includes(chatPartner)) {
      this.contacts = [chatPartner, ...this.contacts.filter(c => c !== chatPartner)];
    }

    console.log('🎯 Active tab:', this.activeTab, 'Selected chat:', this.selectedChat);
    if (this.activeTab === 'chat' && this.selectedChat === chatPartner) {
      console.log('✅ Message should appear in current chat');
      this.chatService.markAsRead(chatPartner).subscribe();
      this.chatService.reportPresence(chatPartner).subscribe();
    } else {
      this.unreadCounts[chatPartner] = (this.unreadCounts[chatPartner] || 0) + 1;
      this.unreadChatCount++;
    }
  }

  handleCommentUpdate(update: any) {
    const { postId, comment } = update;
    const post = this.posts.find(p => p.id === postId);
    if (post && post.commentsList) {
      post.commentsList.push(comment);
      post.commentsCount = post.commentsList.length;
      this.cdr.detectChanges();
    }
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  private scrollToBottom(): void {
    try {
      if (this.chatMessagesContainer) {
        this.chatMessagesContainer.nativeElement.scrollTop = this.chatMessagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) { }
  }
}
