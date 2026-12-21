import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ModerationService } from '../../../service/moderation.services';
import { environment } from '../../../../environments/environment';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-report-detail',
  standalone: true,
  imports: [],
  templateUrl: './report-detail.html',
  styleUrl: './report-detail.css'
})
export class ReportDetailComponent implements OnInit {

  private moderationService = inject(ModerationService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  reporte: any = null;
  cargando: boolean = true;
  error: string | null = null;

  private conditionLabels: Record<string, string> = {
    new: 'Nuevo',
    like_new: 'Como nuevo',
    good: 'Buen estado',
    fair: 'Aceptable',
    poor: 'Gastado'
  };

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.cargando = false;
      this.error = 'No se indicó el reporte a consultar.';
      return;
    }
    this.cargarReporte(id);
  }

  cargarReporte(id: number): void {
    this.cargando = true;
    this.error = null;
    this.moderationService.getReportById(id).subscribe({
      next: (r: any) => {
        const rawImage = String(r.item_image_url || '').replace(/^\/+/, '');
        const imageUrl =
          !rawImage || rawImage.startsWith('http') || rawImage.startsWith('data:')
            ? rawImage
            : `${environment.serverUrl}/${rawImage.startsWith('uploads-imagen/') ? '' : 'uploads-imagen/'}${rawImage}`;

        this.reporte = {
          id: r.id,
          item_id: r.item_id,
          status: r.status,
          seller_id: r.seller_id,
          seller_username: r.seller_username || null,
          producto: r.item_title || `Artículo #${r.item_id}`,
          precio: r.item_price,
          vendedor: r.seller_username || r.reporter_username || 'Desconocido',
          ubicacion: r.item_location || 'No especificada',
          estado: this.conditionLabels[r.item_condition] || r.item_condition || 'No especificado',
          imagen: imageUrl,
          motivo: r.reason || 'Sin motivo especificado',
          descripcion: r.item_description || 'Sin descripción.',
          reporter_username: r.reporter_username || 'Desconocido',
          moderator_username: r.moderator_username || null,
          resolved_at: r.resolved_at || null
        };
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al obtener el reporte:', err);
        this.cargando = false;
        this.error = 'No se pudo cargar el detalle del reporte.';
        this.cdr.detectChanges();
      }
    });
  }

  async resolver(resolution: 'resolved_active' | 'resolved_removed'): Promise<void> {
    const retirar = resolution === 'resolved_removed';
    const confirm = await Swal.fire({
      title: retirar ? '¿Retirar anuncio?' : '¿Mantener anuncio?',
      text: retirar
        ? 'El anuncio se retirará de la plataforma y el reporte quedará cerrado.'
        : 'El anuncio seguirá publicado y el reporte quedará cerrado.',
      icon: retirar ? 'warning' : 'question',
      showCancelButton: true,
      confirmButtonText: retirar ? 'Sí, retirar' : 'Sí, mantener',
      cancelButtonText: 'Cancelar'
    });

    if (!confirm.isConfirmed) return;

    this.moderationService.resolveReport(this.reporte.id, resolution).subscribe({
      next: () => {
        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: retirar ? 'Anuncio retirado' : 'Reporte desestimado',
          showConfirmButton: false,
          timer: 2000
        }).then(() => this.router.navigate(['/reported-products']));
      },
      error: (err) => {
        console.error('Error al resolver el reporte:', err);
        Swal.fire('Error', 'No se pudo resolver el reporte', 'error');
      }
    });
  }

  notificarVendedor(): void {
    if (!this.reporte?.seller_id) {
      Swal.fire('Aviso', 'No se dispone del vendedor para notificar.', 'info');
      return;
    }
    this.router.navigate(['/notification'], {
      queryParams: {
        receiver: this.reporte.seller_id,
        receiverName: this.reporte.seller_username || '',
        itemId: this.reporte.item_id || ''
      }
    });
  }
}