import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { tap, firstValueFrom, Observable } from 'rxjs';
import { IUser } from '../interface/iuser.interface';
import { AuthResponse, LoginCredentials } from '../interface/auth-response.interface';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.serverUrl}/api/auth`;

  private currentUserSignal = signal<Partial<IUser> | null>(null);

  currentUser = computed(() => this.currentUserSignal());
  isLoggedIn = computed(() => this.currentUserSignal() !== null);

  constructor() {
    const savedUser = localStorage.getItem('user_session');
    if (savedUser) {
      try {
        this.currentUserSignal.set(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('user_session');
      }
    }
  }

  login(credentials: LoginCredentials) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        localStorage.setItem('token', response.token);
      })
    );
  }

  async fetchProfile(): Promise<void> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    const user = await firstValueFrom(this.http.get<Partial<IUser>>(`${this.apiUrl}/me`, { headers }));
    localStorage.setItem('user_session', JSON.stringify(user));
    localStorage.setItem('role', user.role ?? 'user');
    this.currentUserSignal.set(user);
  }

  getRole(): string | null {
    return localStorage.getItem('role');
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    localStorage.removeItem('user_session');
    this.currentUserSignal.set(null);
  }

  setCurrentUser(user: Partial<IUser>): void {
    localStorage.setItem('user_session', JSON.stringify(user));
    this.currentUserSignal.set(user);
  }

  updateProfile(userId: number | undefined, data: any): Observable<any> {
    const token = localStorage.getItem('token');
    const headers = new HttpHeaders().set('Authorization', `Bearer ${token}`);
    
    // Cambiamos this.apiUrl (que tiene /api/auth) por la ruta correcta de usuarios (/api/users)
    const baseUrl = this.apiUrl.replace('/auth', ''); 
    
    return this.http.put(`${baseUrl}/users/${userId}`, data, { headers });
  }
}
