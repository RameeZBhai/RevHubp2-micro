import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AuthService } from './auth.service';

export interface Notification {
  id: string;
  type: string;
  message: string;
  readStatus: boolean;
  createdDate: string;
  fromUserId?: string;
  fromUsername?: string;
  fromUserProfilePicture?: string;
  followRequestId?: number;
  actor?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private apiUrl = '/api/notifications';

  constructor(private http: HttpClient, private authService: AuthService) { }

  private getHeaders(): HttpHeaders {
    const user = this.authService.getCurrentUser();
    const token = this.authService.getToken();
    
    let headers = new HttpHeaders();
    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    if (user && user.username) {
      headers = headers.set('X-User-Name', user.username);
    }
    
    return headers;
  }

  getNotifications(): Observable<Notification[]> {
    return this.http.get<Notification[]>(this.apiUrl, { headers: this.getHeaders() });
  }

  markAsRead(id: string): Observable<Notification> {
    return this.http.put<Notification>(`${this.apiUrl}/${id}/read`, {}, { headers: this.getHeaders() });
  }

  markAllAsRead(): Observable<any> {
    return this.http.put(`${this.apiUrl}/read-all`, {}, { headers: this.getHeaders() });
  }

  getUnreadCount(): Observable<number> {
    return this.http.get<number>(`${this.apiUrl}/unread-count`, { headers: this.getHeaders() });
  }

  acceptFollowRequest(followId: number): Observable<string> {
    return this.http.post(`${this.apiUrl}/follow-request/${followId}/accept`, {}, { responseType: 'text', headers: this.getHeaders() });
  }

  rejectFollowRequest(followId: number): Observable<string> {
    return this.http.post(`${this.apiUrl}/follow-request/${followId}/reject`, {}, { responseType: 'text', headers: this.getHeaders() });
  }

  deleteNotification(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, { headers: this.getHeaders() });
  }
}