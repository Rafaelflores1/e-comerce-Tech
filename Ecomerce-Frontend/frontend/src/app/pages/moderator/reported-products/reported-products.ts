import { Component, inject, OnInit, ChangeDetectorRef, NgZone } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { ModerationService } from '../../../service/moderation.services';
import { environment } from '../../../../environments/environment';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-reported-products',
  standalone: true,
  imports: [RouterLink, CurrencyPipe, DatePipe],
  templateUrl: './reported-products.html',
  styleUrls: ['./reported-products.css']
})
export class ReportedProductsComponent implements OnInit {

  private moderationService = inject(ModerationService);
  private cdr = inject(ChangeDetectorRef);
  private ngZone = inject(NgZone);

  articulosReportados: any[] = [];
  cargando: boolean = true;

  ngOnInit(): void {
    this.cargarReportes();
  }

  cargarReportes(): void {
    this.cargando = true;
    this.moderationService.getReportedProducts().subscribe({
      next: (response: any) => {
        if (Array.isArray(response)) {
          this.articulosReportados = response;
        } else if (response && Array.isArray(response.reports)) {
          this.articulosReportados = response.reports;
        } else if (response && Array.isArray(response.data)) {
          this.articulosReportados = response.data;
        } else {
          this.articulosReportados = [];
        }

        this.cargando = false; 
        this.cdr.detectChanges(); 
      },
      error: (err) => {
        console.error('Error al obtener reportes:', err);
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }

  async desestimarReporte(reporteId: number): Promise<void> {
    const confirm = await Swal.fire({
      title: '¿Desestimar reporte?',
      text: 'El anuncio seguirá publicado y el reporte quedará cerrado.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sí, desestimar',
      cancelButtonText: 'Cancelar'
    });

    if (confirm.isConfirmed) {
      this.moderationService.resolveReport(reporteId, 'resolved_active').subscribe({
        next: () => {
          this.ngZone.run(() => {
            this.articulosReportados = this.articulosReportados.filter(
              item => Number(item.id) !== Number(reporteId)
            );
            this.cdr.detectChanges();
          });

          Swal.fire({
            toast: true,
            position: 'top-end',
            icon: 'success',
            title: 'Reporte desestimado',
            showConfirmButton: false,
            timer: 2000
          });
        },
        error: (err) => {
          console.error('Error al desestimar reporte:', err);
          Swal.fire('Error', 'No se pudo desestimar el reporte', 'error');
        }
      });
    }
  }

  async eliminarArticulo(reporteId: number): Promise<void> {
    const confirm = await Swal.fire({
      title: '¿Eliminar artículo?',
      text: 'Se retirará el anuncio de la plataforma.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (confirm.isConfirmed) {
      this.moderationService.resolveReport(reporteId, 'resolved_removed').subscribe({
        next: () => {
          this.ngZone.run(() => {
            this.articulosReportados = this.articulosReportados.filter(
              item => Number(item.id) !== Number(reporteId)
            );
            this.cdr.detectChanges();
          });

          Swal.fire('Eliminado', 'El artículo ha sido retirado', 'success');
        },
        error: (err) => {
          console.error('Error al eliminar producto:', err);
          Swal.fire('Error', 'No se pudo eliminar el artículo', 'error');
        }
      });
    }
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="75" height="75" viewBox="0 0 24 24" fill="%23f3f4f6" stroke="%239ca3af" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>';
  }

  getImagenUrl(reporte: any): string {
    const item = reporte.item || reporte.product || reporte.articulo;
    if (!item) return '';

    let rawUrl = item.image_url || item.imagen_url || item.image || item.imagen;

    if (Array.isArray(item.images) && item.images.length > 0) {
      rawUrl = item.images[0].url || item.images[0];
    } else if (Array.isArray(item.imagenes) && item.imagenes.length > 0) {
      rawUrl = item.imagenes[0].url || item.imagenes[0];
    }

    if (!rawUrl) return '';

    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://') || rawUrl.startsWith('data:')) {
      return rawUrl;
    }

    const backendBaseUrl = environment.serverUrl;
    const cleanPath = String(rawUrl).replace(/^\/+/, '');

    // Las fotos subidas se guardan como nombre de archivo suelto en /uploads-imagen
    return `${backendBaseUrl}/${cleanPath.startsWith('uploads-imagen/') ? '' : 'uploads-imagen/'}${cleanPath}`;
  }
}