import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  // Modify URL to use API Gateway
  let modifiedReq = req;
  if (req.url.startsWith('/api/')) {
    modifiedReq = req.clone({
      url: `http://localhost:8080${req.url}`
    });
  }

  if (token && !req.url.includes('/auth/')) {
    const user = authService.getCurrentUser();
    let headers = modifiedReq.headers.set('Authorization', `Bearer ${token}`);

    if (user && user.username) {
      headers = headers.set('X-User-Name', user.username);
    } else {
      // Fallback: try to get username from localStorage
      const storedUser = localStorage.getItem('currentUser');
      if (storedUser) {
        const userData = JSON.parse(storedUser);
        if (userData.username) {
          headers = headers.set('X-User-Name', userData.username);
        }
      }
    }

    const authReq = modifiedReq.clone({ headers });
    return next(authReq);
  }


  return next(modifiedReq);
};