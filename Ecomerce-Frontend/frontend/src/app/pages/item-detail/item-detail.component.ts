import { Component, inject, OnInit, OnDestroy, ChangeDetectorRef, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ItemService } from '../../service/item.service';
import { AuthService } from '../../service/auth.service';
import { IItem } from '../../interface/iitem.interface';
import Swal from 'sweetalert2';
import { MessageServiceServices } from '../../service/message-service.services';
import { ModerationService } from '../../service/moderation.services';
import type * as Leaflet from 'leaflet';

@Component({
  selector: 'app-item-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './item-detail.component.html',
  styleUrls: ['./item-detail.component.css']
})
export class ItemDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private itemService = inject(ItemService);
  public authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef);
  item = signal<IItem | null>(null);
  private messageService = inject(MessageServiceServices)
  private moderationService = inject(ModerationService);

  private detailMap?: Leaflet.Map;
  
  activePhoto = '';
  isLoading = signal(true); // Cambiado a Signal 

  ngOnInit(): void {
  const itemId = this.route.snapshot.paramMap.get('id');
  if (itemId) {
    this.loadItem(+itemId);
  } else {
    this.isLoading.set(false); // ¡Corregido usando .set()!
  }
}

async loadItem(id: number) {
  this.isLoading.set(true); 

  try {
    const response = await this.itemService.getById(id);
    console.log('Objeto completo del item:', response);
    this.item.set(response); 
    
    // Le decimos a TypeScript que confíe en nosotros un momento usando 'any'
    const itemData: any = response; 
    
    if (itemData.photos && itemData.photos.length > 0) {
      this.activePhoto = itemData.photos[0].url;
    }
  } catch (err) {
    console.error("Error al cargar el producto:", err);
  } finally {
    this.isLoading.set(false); 
  }

  // En zoneless forzamos el render y luego inicializamos Leaflet sobre el contenedor ya presente
  this.cdr.detectChanges();
  this.renderMapIfPossible();
}

private async renderMapIfPossible(): Promise<void> {
  const it = this.item();
  if (!it || it.latitude == null || it.longitude == null) return;

  const el = document.getElementById('item-map');
  if (!el) return;

  // Leaflet se carga bajo demanda para no engordar el bundle inicial
  const L = await import('leaflet');

  this.destroyMap();

  const lat = Number(it.latitude);
  const lng = Number(it.longitude);

  const map = L.map(el, { scrollWheelZoom: false }).setView([lat, lng], 13);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap',
  }).addTo(map);

  // Zona aproximada (no la dirección exacta del vendedor)
  L.circle([lat, lng], {
    radius: 1500,
    color: '#198754',
    fillColor: '#198754',
    fillOpacity: 0.15,
  }).addTo(map);

  L.circleMarker([lat, lng], {
    radius: 8,
    color: '#ffffff',
    weight: 2,
    fillColor: '#198754',
    fillOpacity: 1,
  }).addTo(map);

  this.detailMap = map;
}

private destroyMap(): void {
  if (this.detailMap) {
    this.detailMap.remove();
    this.detailMap = undefined;
  }
}

ngOnDestroy(): void {
  this.destroyMap();
}

  // Cambiar la foto principal por la seleccionada en las miniaturas
  setActivePhoto(photoUrl: string): void {
    this.activePhoto = photoUrl;
  }

  // Simular la acción de contacto
  async onContact(): Promise<void> {
  if (!this.authService.isLoggedIn()) {
    Swal.fire('Inicia sesión', 'Debes iniciar sesión para contactar al vendedor.', 'info');
    this.router.navigate(['/login']);
    return;
  }

  const { value: text } = await Swal.fire({
    title: `Contactar a ${this.item()?.user?.username || 'Vendedor'}`,
    input: 'textarea',
    inputLabel: 'Escribe tu mensaje para iniciar el chat',
    inputPlaceholder: 'Hola, estoy interesado en tu artículo...',
    inputAttributes: {
      'aria-label': 'Escribe tu mensaje aquí'
    },
    showCancelButton: true,
    confirmButtonText: 'Enviar mensaje',
    cancelButtonText: 'Cancelar',
    confirmButtonColor: '#198754',
    cancelButtonColor: '#6c757d'
  });

if (text) {
    const payload = {
      item_id: this.item()!.id,
      receiver_id: Number(this.item()!.user_id || this.item()!.user?.id || 0),
      message_text: text
    };

    try {
      // 1. Esperamos a que la promesa del servicio se resuelva
      const response = await this.messageService.sendMessage(payload);

      // 2. Mostramos el mensaje de éxito
      await Swal.fire({
        title: '¡Mensaje Enviado!',
        text: 'Tu mensaje ha sido enviado con éxito. Puedes seguir la conversación en tus chats.',
        icon: 'success',
        confirmButtonColor: '#198754'
      });

      // 3. Redirigimos al panel en la pestaña de mensajes
      this.router.navigate(['/dashboard'], { queryParams: { tab: 'mensajes' } });

    } catch (err) {
      // 4. Capturamos cualquier error del servidor
      console.error('Error al enviar el mensaje:', err);
      Swal.fire('Error', 'No se pudo enviar el mensaje, intétalo de nuevo.', 'error');
    }
  }
}

  // Reportar el anuncio (envío real al equipo de moderación)
  async onReport(): Promise<void> {
    if (!this.authService.isLoggedIn()) {
      Swal.fire('Inicia sesión', 'Debes iniciar sesión para reportar un artículo.', 'info');
      return;
    }

    if (this.isOwner()) {
      Swal.fire('Aviso', 'No puedes reportar tu propio artículo.', 'warning');
      return;
    }

    const item = this.item();
    if (!item) return;

    const { value: reason } = await Swal.fire({
      title: 'Reportar Anuncio',
      input: 'select',
      inputOptions: {
        inappropriate: 'Contenido inapropiado / ofensivo',
        scam: 'Sospecha de fraude / estafa',
        counterfeit: 'Copia o falsificación',
        wrong_category: 'Categoría incorrecta',
        other: 'Otro motivo'
      },
      inputPlaceholder: 'Selecciona un motivo',
      showCancelButton: true,
      confirmButtonText: 'Enviar Reporte',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc3545',
      cancelButtonColor: '#6c757d'
    });

    if (!reason) return;

    this.moderationService.reportItem(item.id, reason).subscribe({
      next: () => {
        this.item.update(current => current ? { ...current, status: 'under_review' } : null);
        Swal.fire({
          title: 'Reportado con éxito',
          text: 'El anuncio ha sido enviado al equipo de moderación para su revisión.',
          icon: 'warning',
          confirmButtonColor: '#dc3545'
        });
      },
      error: (err) => {
        console.error('Error al reportar el anuncio:', err);
        const msg = err?.error?.error || 'No se pudo enviar el reporte, inténtalo de nuevo.';
        Swal.fire('Error', msg, 'error');
      }
    });
  }

  // Abrir una incidencia entre comprador y vendedor (gestión de moderación)
  async onIncident(): Promise<void> {
    if (!this.authService.isLoggedIn()) {
      Swal.fire('Inicia sesión', 'Debes iniciar sesión para abrir una incidencia.', 'info');
      return;
    }

    if (this.isOwner()) {
      Swal.fire('Aviso', 'No puedes abrir una incidencia sobre tu propio artículo.', 'warning');
      return;
    }

    const item = this.item();
    if (!item) return;

    const { value: form } = await Swal.fire({
      title: 'Abrir Incidencia',
      html: `
        <input id="swal-subject" class="swal2-input" placeholder="Asunto (p. ej. no recibí el artículo)" maxlength="150">
        <textarea id="swal-description" class="swal2-textarea" placeholder="Describe el problema en detalle (opcional)"></textarea>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: 'Enviar Incidencia',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#0B7A3E',
      cancelButtonColor: '#6c757d',
      preConfirm: () => {
        const subject = (document.getElementById('swal-subject') as HTMLInputElement)?.value?.trim();
        if (!subject) {
          Swal.showValidationMessage('El asunto es obligatorio');
          return false;
        }
        if (subject.length > 150) {
          Swal.showValidationMessage('El asunto no puede superar los 150 caracteres');
          return false;
        }
        const description = (document.getElementById('swal-description') as HTMLTextAreaElement)?.value?.trim();
        return { subject, description: description || undefined };
      }
    });

    if (!form) return;

    this.moderationService.createIncident(item.id, form.subject, form.description).subscribe({
      next: () => {
        Swal.fire({
          title: 'Incidencia enviada',
          text: 'El equipo de moderación revisará tu incidencia.',
          icon: 'success',
          confirmButtonColor: '#0B7A3E'
        });
      },
      error: (err) => {
        console.error('Error al abrir incidencia:', err);
        const msg = err?.error?.error || 'No se pudo enviar la incidencia, inténtalo de nuevo.';
        Swal.fire('Error', msg, 'error');
      }
    });
  }

  // Helpers para traducciones de estados
  getConditionLabel(condition: string): string {
    const labels: Record<string, string> = {
      new: 'Nuevo',
      like_new: 'Como nuevo',
      good: 'Buen estado',
      fair: 'Aceptable',
      poor: 'Gastado'
    };
    return labels[condition] || condition;
  }

  getConditionClass(condition: string): string {
    const classes: Record<string, string> = {
      new: 'bg-success-subtle text-success border border-success-subtle',
      like_new: 'bg-info-subtle text-info-emphasis border border-info-subtle',
      good: 'bg-primary-subtle text-primary-emphasis border border-primary-subtle',
      fair: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
      poor: 'bg-danger-subtle text-danger border border-danger-subtle'
    };
    return classes[condition] || 'bg-secondary-subtle';
  }

  // Verificar si el usuario actual es el dueño del anuncio
  isOwner(): boolean {
    const currentUser = this.authService.currentUser();
    return !!currentUser && !!this.item() && this.item()!.user_id === currentUser.id;
  }

  // Verificar si es favorito
  isFavorite(): boolean {
    if (!this.item()) return false;
    const currentUser = this.authService.currentUser();
    const favKey = currentUser ? `favs_${currentUser.username}` : 'favs_guest';
    const savedFavs: number[] = JSON.parse(localStorage.getItem(favKey) || '[]');
    return savedFavs.includes(this.item()!.id);
  }

  // Alternar favorito
  toggleFavorite(): void {
    if (!this.item() || !this.item()!.id) return;
    const currentUser = this.authService.currentUser();
    const favKey = currentUser ? `favs_${currentUser.username}` : 'favs_guest';
    let savedFavs: number[] = JSON.parse(localStorage.getItem(favKey) || '[]');

    if (savedFavs.includes(this.item()!.id)) {
      savedFavs = savedFavs.filter(favId => favId !== this.item()!.id);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Eliminado de favoritos',
        showConfirmButton: false,
        timer: 1500
      });
    } else {
      savedFavs.push(this.item()!.id);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: 'Añadido a favoritos',
        showConfirmButton: false,
        timer: 1500
      });
    }
    localStorage.setItem(favKey, JSON.stringify(savedFavs));
  }
}
