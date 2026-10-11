import { Component, inject, OnInit, ChangeDetectorRef, NgZone } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ModerationService } from '../../../service/moderation.services';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-incidents',
  standalone: true,
  imports: [],
  templateUrl: './incidents.html',
  styleUrls: ['./incidents.css']
})
export class IncidentsComponent implements OnInit {

  private moderationService = inject(ModerationService);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);

  incidencias: any[] = [];
  cargando: boolean = true;
  error: string | null = null;

  ngOnInit(): void {
    this.cargarIncidencias();
  }

  cargarIncidencias(): void {
    this.cargando = true;
    this.error = null;
    this.moderationService.getIncidents().subscribe({
      next: (data: any) => {
        this.incidencias = Array.isArray(data) ? data : [];
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al obtener incidencias:', err);
        this.cargando = false;
        this.error = 'No se pudieron cargar las incidencias.';
        this.cdr.detectChanges();
      }
    });
  }

  async resolver(incidencia: any): Promise<void> {
    const { value: nota } = await Swal.fire({
      title: 'Resolver incidencia',
      text: `¿Confirmas la resolución de la incidencia "${incidencia.subject}"?`,
      icon: 'question',
      input: 'textarea',
      inputLabel: 'Nota de la resolución (opcional)',
      inputPlaceholder: 'Escribe aquí el motivo de la resolución...',
      showCancelButton: true,
      confirmButtonText: 'Sí, resolver',
      cancelButtonText: 'Cancelar'
    });

    if (nota === undefined) return;

    this.moderationService.resolveIncident(incidencia.id, nota || undefined).subscribe({
      next: () => {
        this.ngZone.run(() => {
          this.incidencias = this.incidencias.filter(i => Number(i.id) !== Number(incidencia.id));
          this.cdr.detectChanges();
        });
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Incidencia resuelta',
          showConfirmButton: false,
          timer: 2000
        });
      },
      error: (err) => {
        console.error('Error al resolver incidencia:', err);
        Swal.fire('Error', 'No se pudo resolver la incidencia', 'error');
      }
    });
  }

  formatFecha(fecha: string): string {
    const dp = new DatePipe('es-ES');
    return dp.transform(fecha, 'dd/MM/yyyy') || fecha;
  }

  getEstadoLabel(status: string): string {
    const labels: Record<string, string> = {
      open: 'Abierta',
      in_review: 'En revisión',
      resolved: 'Resuelta'
    };
    return labels[status] || status;
  }
}