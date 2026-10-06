import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ReportedProduct, ReportItem } from '../interface/reported-product.interface';

export interface ModeracionStats {
  reportesPendientes: number;
  incidenciasAbiertas: number;
}

@Injectable({
  providedIn: 'root'
})
export class ModerationService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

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

  // Resolver reporte (Desestimar o Borrar Anuncio)
  resolveReport(id: number, resolution: 'resolved_active' | 'resolved_removed'): Observable<any> {
    return this.http.patch<any>(
      `${this.apiUrl}/reports/${id}/resolve`,
      { resolution },
      { headers: this.getHeaders() }
    );
  }

  // Obtener estadísticas de moderación
  getEstadisticas(): Observable<ModeracionStats> {
    return this.http.get<ModeracionStats>(`${this.apiUrl}/admin/stats`, {
      headers: this.getHeaders()
    });
  }

  getIncidenciasAbiertas(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/moderacion/incidencias`, {
      headers: this.getHeaders()
    });
  }
}
 