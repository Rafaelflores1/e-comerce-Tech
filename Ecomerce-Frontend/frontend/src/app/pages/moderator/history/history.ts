import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ModerationService } from '../../../service/moderation.services';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [],
  templateUrl: './history.html',
  styleUrls: ['./history.css']
})
export class HistoryComponent implements OnInit {

  private moderationService = inject(ModerationService);
  private cdr = inject(ChangeDetectorRef);

  historial: any[] = [];
  cargando: boolean = true;
  error: string | null = null;

  ngOnInit(): void {
    this.cargarHistorial();
  }

  cargarHistorial(): void {
    this.cargando = true;
    this.error = null;

    const activos = this.moderationService.getReportedProducts('resolved_active');
    const retirados = this.moderationService.getReportedProducts('resolved_removed');

    activos.subscribe({
      next: (aResolved: any) => {
        retirados.subscribe({
          next: (rResolved: any) => {
            const a = Array.isArray(aResolved) ? aResolved : [];
            const r = Array.isArray(rResolved) ? rResolved : [];
            this.historial = this.mapear([...a, ...r]);
            this.cargando = false;
            this.cdr.detectChanges();
          },
          error: (err) => {
            console.error('Error al obtener historial retirado:', err);
            this.historial = this.mapear(Array.isArray(aResolved) ? aResolved : []);
            this.cargando = false;
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => {
        console.error('Error al obtener historial:', err);
        this.cargando = false;
        this.error = 'No se pudo cargar el historial de moderación.';
        this.cdr.detectChanges();
      }
    });
  }

  private mapear(reportes: any[]): any[] {
    const dp = new DatePipe('es-ES');
    return reportes.map(r => {
      const fecha = new Date(r.resolved_at || r.created_at);
      const retirado = r.status === 'resolved_removed';
      return {
        id: r.id,
        fecha: dp.transform(fecha, 'dd/MM/yyyy') || '',
        hora: dp.transform(fecha, 'HH:mm') || '',
        accion: retirado ? 'Anuncio retirado' : 'Reporte revisado',
        producto: r.item?.title || r.item_title || `Artículo #${r.item_id}`,
        usuario: r.moderator?.username || r.moderator_username || 'Moderador',
        resultado: retirado ? 'Retirado' : 'Mantenido'
      };
    }).sort((a, b) => new Date(b.fecha.split('/').reverse().join('-') + 'T' + b.hora).getTime()
                     - new Date(a.fecha.split('/').reverse().join('-') + 'T' + a.hora).getTime());
  }

  getResultClass(resultado: string): string {
    if (resultado === 'Mantenido') return 'green';
    if (resultado === 'Retirado') return 'red';
    return 'blue';
  }
}