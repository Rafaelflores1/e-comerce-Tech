import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ModerationService } from '../../../service/moderation.services';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-notification',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './notification.html',
  styleUrls: ['./notification.css']
})
export class NotificationComponent implements OnInit {

  private moderationService = inject(ModerationService);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  asunto = '';

  mensaje = '';

  enviada = false;

  destinatarioId: number | null = null;

  destinatarioNombre = '';

  enviando = false;

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.destinatarioId = params['receiver'] ? Number(params['receiver']) : null;
      this.destinatarioNombre = params['receiverName'] || '';
    });
  }

  enviar(){
    if (!this.destinatarioId) {
      Swal.fire('Aviso', 'No se ha indicado un destinatario para la notificación.', 'info');
      return;
    }

    if (!this.asunto.trim() || !this.mensaje.trim()) {
      Swal.fire('Aviso', 'Debes rellenar el asunto y el mensaje.', 'warning');
      return;
    }

    this.enviando = true;

    this.moderationService.sendNotification(this.destinatarioId, this.asunto.trim(), this.mensaje.trim()).subscribe({
      next: () => {
        this.enviando = false;
        this.enviada = true;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.enviando = false;
        console.error('Error al enviar notificación:', err);
        Swal.fire('Error', 'No se pudo enviar la notificación', 'error');
        this.cdr.detectChanges();
      }
    });
  }

}