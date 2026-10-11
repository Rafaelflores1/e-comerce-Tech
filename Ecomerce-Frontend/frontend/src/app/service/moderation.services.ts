import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReportedProduct, ReportItem } from '../interface/reported-product.interface';
import { environment } from '../../environments/environment';

export interface ModeracionStats {
  reports: {
    pending: number;
    resolved_active: number;
    resolved_removed: number;
    total: number;
  };
  items: {
    under_review: number;
  };
  incidents: {
    open: number;
    in_review: number;
    resolved: number;
    total: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class ModerationService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token');
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  // Obtener artículos reportados por estado
  getReportedProducts(status?: string): Observable<any> {
    const url = status 
      ? `${this.apiUrl}/reports?status=${status}` 
      : `${this.apiUrl}/reports`;

    return this.http.get<any>(url, {
      headers: this.getHeaders()
    });
  }

  // Alias para mantener compatibilidad si se usa en otros componentes
  getReports(status: string = 'pending'): Observable<ReportItem[]> {
    return this.getReportedProducts(status);
  }

  // Reportar un artículo desde la ficha del producto (cualquier usuario autenticado)
  reportItem(item_id: number, reason: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/reports`, { item_id, reason }, {
      headers: this.getHeaders()
    });
  }

  // Resolver reporte (Desestimar o Borrar Anuncio)
  resolveReport(id: number, resolution: 'resolved_active' | 'resolved_removed'): Observable<any> {
    return this.http.patch<any>(
      `${this.apiUrl}/reports/${id}/resolve`,
      { resolution },
      { headers: this.getHeaders() }
    );
  }

  // Detalle de un reporte
  getReportById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/reports/${id}`, {
      headers: this.getHeaders()
    });
  }

  // Obtener estadísticas de moderación
  getEstadisticas(): Observable<ModeracionStats> {
    return this.http.get<ModeracionStats>(`${this.apiUrl}/admin/stats`, {
      headers: this.getHeaders()
    });
  }

  // Incidencias
  getIncidents(status?: string): Observable<any> {
    const url = status
      ? `${this.apiUrl}/incidents?status=${status}`
      : `${this.apiUrl}/incidents`;
    return this.http.get<any>(url, {
      headers: this.getHeaders()
    });
  }

  getIncidentById(id: number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/incidents/${id}`, {
      headers: this.getHeaders()
    });
  }

  createIncident(item_id: number, subject: string, description?: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/incidents`, { item_id, subject, description }, {
      headers: this.getHeaders()
    });
  }

  updateIncidentStatus(id: number, status: 'open' | 'in_review'): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/incidents/${id}/status`, { status }, {
      headers: this.getHeaders()
    });
  }

  resolveIncident(id: number, resolution_note?: string): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/incidents/${id}/resolve`, { resolution_note }, {
      headers: this.getHeaders()
    });
  }

  // Notificaciones
  getMyNotifications(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/notifications`, {
      headers: this.getHeaders()
    });
  }

  getUnreadNotifications(): Observable<{ unread: number }> {
    return this.http.get<{ unread: number }>(`${this.apiUrl}/notifications/unread-count`, {
      headers: this.getHeaders()
    });
  }

  sendNotification(recipient_id: number, subject: string, message: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/notifications`, { recipient_id, subject, message }, {
      headers: this.getHeaders()
    });
  }

  markNotificationRead(id: number): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/notifications/${id}/read`, {}, {
      headers: this.getHeaders()
    });
  }
}
 