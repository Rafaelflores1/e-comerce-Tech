import { Component, inject, OnInit } from '@angular/core';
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

  reportesPendientes: number = 0;
  incidenciasAbiertas: number = 0;
  cargando: boolean = true;

  ngOnInit(): void {
    this.cargarEstadisticas();
  }

  cargarEstadisticas(): void {
    this.cargando = true;

    // Opción A: Si tu API devuelve directamente los contadores
    this.moderationService.getEstadisticas().subscribe({
      next: (data) => {
        this.reportesPendientes = data.reportesPendientes;
        this.incidenciasAbiertas = data.incidenciasAbiertas;
        this.cargando = false;
      },
      error: (err) => {
        console.error('Error al obtener estadísticas de moderación:', err);
        this.cargando = false;
      }
    });
  }
}