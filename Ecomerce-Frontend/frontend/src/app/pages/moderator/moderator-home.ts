import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ModerationService } from '../../service/moderation.services';


@Component({
  selector: 'app-moderator-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './moderator-home.html',
  styleUrls: ['./moderator-home.css']
})
export class ModeratorHomeComponent implements OnInit {
  private moderationService = inject(ModerationService);
  private cdr = inject(ChangeDetectorRef);

  reportesPendientes: number = 0;
  incidenciasAbiertas: number = 0;
  cargando: boolean = true;

  ngOnInit(): void {
    this.cargarEstadisticas();
  }

  cargarEstadisticas(): void {
    this.cargando = true;

    this.moderationService.getEstadisticas().subscribe({
      next: (data: any) => {
        this.reportesPendientes = data?.reports?.pending ?? 0;
        this.incidenciasAbiertas = data?.incidents?.open ?? 0;
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al obtener estadísticas de moderación:', err);
        this.cargando = false;
        this.cdr.detectChanges();
      }
    });
  }
}