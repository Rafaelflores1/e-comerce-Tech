import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class MessageServiceServices {
  private apiUrl = `${environment.serverUrl}/api/messages`;

  constructor(private http: HttpClient) {}

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders().set('Authorization', `Bearer ${token}`);
  }

  // 1. Obtener conversaciones usando Promesas
  async getConversations(): Promise<any> {
    return firstValueFrom(
      this.http.get(`${this.apiUrl}/conversations`, { headers: this.getHeaders() })
    );
  }

  // 2. Obtener historial de chat usando Promesas
  async getChatHistory(itemId: number, userId: number): Promise<any> {
    return firstValueFrom(
      this.http.get(`${this.apiUrl}/chat/${itemId}/${userId}`, { headers: this.getHeaders() })
    );
  }

  // 3. Enviar un mensaje usando Promesas
  async sendMessage(data: { item_id: number; receiver_id: number; message_text: string }): Promise<any> {
    return firstValueFrom(
      this.http.post(this.apiUrl, data, { headers: this.getHeaders() })
    );
  }

  // 4. Marcar como leído usando Promesas
  async markAsRead(messageId: number): Promise<any> {
    return firstValueFrom(
      this.http.patch(`${this.apiUrl}/${messageId}/read`, {}, { headers: this.getHeaders() })
    );
  }
}
