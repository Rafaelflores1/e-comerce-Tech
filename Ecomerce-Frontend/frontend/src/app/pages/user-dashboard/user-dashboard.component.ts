import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../service/auth.service';
import { ItemService } from '../../service/item.service';
import { IItem } from '../../interface/iitem.interface';
import { ItemCardComponent } from '../../components/item-card/item-card.component';
import Swal from 'sweetalert2';
import { MessageServiceServices } from '../../service/message-service.services';

interface Message {
  sender: 'me' | 'other';
  text: string;
  time: string;
}

@Component({
  selector: 'app-user-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ItemCardComponent],
  templateUrl: './user-dashboard.component.html',
  styleUrls: ['./user-dashboard.component.css']
})
export class UserDashboardComponent implements OnInit {
  authService = inject(AuthService);
  private itemService = inject(ItemService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);
  private messageService = inject(MessageServiceServices);

  activeTab: 'anuncios' | 'favoritos' | 'mensajes' | 'perfil' = 'anuncios';

  // Mis anuncios y favoritos
  myItems: IItem[] = [];
  favoriteItems: IItem[] = [];
  isLoadingItems: boolean = false;

  // Formulario Perfil
  userProfile = {
    username: '',
    apellido: '',
    email: '',
    avatar_url: '',
    password: ''
  };

  // Chats / Mensajería
  chats: any[] = [];
  selectedChat: any = null;
  messagesList: any[] = [];
  newMessageText: string = '';
  isLoadingConversations: boolean = false;

  ngOnInit(): void {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadUserData();
    this.loadMyItems();
    this.loadFavorites();
    this.loadConversations();
  }

  // Cargar datos del usuario logueado en el objeto de perfil
  loadUserData(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.userProfile = {
        username: user.username || '',
        apellido: user.apellido || '',
        email: user.email || '',
        avatar_url: user.avatar_url || '',
        password: ''
      };
    }
  }

  // Cargar mis anuncios publicados
  async loadMyItems(): Promise<void> {
    this.isLoadingItems = true;
    try {
      const currentUser = this.authService.currentUser();
      const userId = currentUser?.id || 1;
      
      const response = await this.itemService.getAll({ per_page: 50 });
      this.myItems = response.results.filter(
        item => item.user_id === userId || item.user?.username === currentUser?.username
      );
    } catch (error) {
      console.error('Error al cargar mis anuncios:', error);
    } finally {
      this.isLoadingItems = false;
      this.cdr.detectChanges();
    }
  }

  // Eliminar un anuncio propio
  async deleteItem(itemId: number): Promise<void> {
    if (!itemId) return;

    const result = await Swal.fire({
      title: '¿Eliminar anuncio?',
      text: 'Esta acción no se puede deshacer. El producto se borrará permanentemente.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#6c757d',
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      try {
        // Si tu servicio tiene API en backend para borrar, puedes descomentar la siguiente línea:
        // await this.itemService.delete(itemId);

        // 1. Quitar el anuncio de la lista local
        this.myItems = this.myItems.filter(item => item.id !== itemId);
        
        // 2. Refrescar la vista inmediatamente
        this.cdr.detectChanges();

        Swal.fire({
          title: '¡Eliminado!',
          text: 'Tu anuncio ha sido eliminado correctamente.',
          icon: 'success',
          confirmButtonColor: '#198754',
          timer: 2000,
          showConfirmButton: false
        });
      } catch (error) {
        console.error('Error al eliminar el anuncio:', error);
        Swal.fire('Error', 'No se pudo eliminar el anuncio.', 'error');
      }
    }
  }

  onImageError(event: any): void {
    event.target.onerror = null; 
    event.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="%236c757d" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
  }

  // Cargar Favoritos persistentes desde localStorage
  async loadFavorites(): Promise<void> {
    try {
      const currentUser = this.authService.currentUser();
      const favKey = `favs_${currentUser?.username || 'global'}`;
      
      const rawFavs = localStorage.getItem(favKey);
      let savedFavs: number[] = [];

      if (rawFavs === null) {
        savedFavs = [2, 4];
        localStorage.setItem(favKey, JSON.stringify(savedFavs));
      } else {
        savedFavs = JSON.parse(rawFavs);
      }

      if (savedFavs.length === 0) {
        this.favoriteItems = [];
        return;
      }

      const response = await this.itemService.getAll({ per_page: 50 });
      this.favoriteItems = response.results.filter(item => item.id && savedFavs.includes(item.id));
    } catch (error) {
      console.error('Error al cargar favoritos:', error);
    } finally {
      this.cdr.detectChanges();
    }
  }

  // Eliminar de favoritos de forma definitiva
  removeFavorite(itemId: number): void {
    const currentUser = this.authService.currentUser();
    const favKey = `favs_${currentUser?.username || 'global'}`;
    let savedFavs: number[] = JSON.parse(localStorage.getItem(favKey) || '[]');
    
    savedFavs = savedFavs.filter(id => id !== itemId);
    localStorage.setItem(favKey, JSON.stringify(savedFavs));
    this.favoriteItems = this.favoriteItems.filter(item => item.id !== itemId);
    this.cdr.detectChanges();
    
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'success',
      title: 'Eliminado de favoritos',
      showConfirmButton: false,
      timer: 1500
    });
  }

  // Manejar selección de imagen de perfil
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      if (!file.type.startsWith('image/')) {
        Swal.fire('Error', 'Por favor, selecciona un archivo de imagen válido.', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.userProfile.avatar_url = e.target.result;

        Swal.fire({
          toast: true,
          position: 'top-end',
          icon: 'success',
          title: 'Imagen cargada en el formulario',
          showConfirmButton: false,
          timer: 1500
        });
      };
      reader.readAsDataURL(file);
    }
  }

  // Guardar datos del Perfil
  updateProfile(): void {
    if (!this.userProfile.username || !this.userProfile.email) {
      Swal.fire('Campos incompletos', 'Por favor, rellena los campos requeridos.', 'warning');
      return;
    }

    const currentUser = this.authService.currentUser();
    const userId = currentUser?.id;

    const updatedData = {
      username: this.userProfile.username,
      apellido: this.userProfile.apellido,
      email: this.userProfile.email,
      avatar_url: this.userProfile.avatar_url,
      ...(this.userProfile.password ? { password: this.userProfile.password } : {})
    };
    
    this.authService.updateProfile(userId, updatedData).subscribe({
      next: () => {
        const fullUpdatedUser = { ...currentUser, ...updatedData };
        this.authService.setCurrentUser(fullUpdatedUser);
        
        Swal.fire({
          title: '¡Perfil Actualizado!',
          text: 'Los cambios se han guardado con éxito.',
          icon: 'success',
          confirmButtonColor: '#198754'
        });
        
        this.userProfile.password = '';
      },
      error: (err) => {
        console.error('Error al actualizar perfil:', err);
        Swal.fire('Error', 'No se pudieron guardar los cambios.', 'error');
      }
    });
  }

  // Cambiar pestaña activa
  setTab(tab: 'anuncios' | 'favoritos' | 'mensajes' | 'perfil'): void {
    this.activeTab = tab;
    this.selectedChat = null;
  }

  // Cargar lista de conversaciones
  async loadConversations(): Promise<void> {
    this.isLoadingConversations = true;
    try {
      this.chats = await this.messageService.getConversations();
    } catch (error) {
      console.error('Error al cargar conversaciones:', error);
    } finally {
      this.isLoadingConversations = false;
      this.cdr.detectChanges();
    }
  }

  // Seleccionar conversación y cargar mensajes
  async selectChat(chat: any): Promise<void> {
    this.selectedChat = chat;
    chat.unread = false; 
    
    try {
      const currentUserId = this.authService.currentUser()?.id;
      const otherUserId = (chat.buyer_id === currentUserId) ? chat.seller_id : chat.buyer_id;
      
      this.messagesList = await this.messageService.getChatHistory(chat.item_id, otherUserId);
    } catch (error) {
      console.error('Error al cargar historial:', error);
      this.messagesList = [];
    } finally {
      this.cdr.detectChanges();
    }
  }

  // Enviar mensaje real
  async sendRealMessage(): Promise<void> {
    if (!this.newMessageText.trim() || !this.selectedChat) return;

    const currentUserId = this.authService.currentUser()?.id;
    const receiverId = (this.selectedChat.buyer_id === currentUserId) 
      ? this.selectedChat.seller_id 
      : this.selectedChat.buyer_id;

    const payload = {
      item_id: this.selectedChat.item_id,
      receiver_id: receiverId,
      message_text: this.newMessageText.trim()
    };

    try {
      const sentMessage = await this.messageService.sendMessage(payload);
      
      this.messagesList.push(sentMessage);
      this.newMessageText = '';
      this.selectedChat.lastMessage = payload.message_text;

    } catch (error) {
      console.error('Error al enviar mensaje:', error);
      Swal.fire('Error', 'No se pudo enviar el mensaje', 'error');
    } finally {
      this.cdr.detectChanges();
    }
  }

  // Enviar mensaje simulado
  sendMessage(): void {
    if (!this.newMessageText.trim() || !this.selectedChat) return;

    const myMsg: Message = {
      sender: 'me',
      text: this.newMessageText,
      time: 'Hace un momento'
    };

    if (!this.selectedChat.messages) {
      this.selectedChat.messages = [];
    }

    this.selectedChat.messages.push(myMsg);
    this.selectedChat.lastMessage = this.newMessageText;
    const sentText = this.newMessageText;
    this.newMessageText = '';

    setTimeout(() => {
      if (this.selectedChat) {
        const replyMsg: Message = {
          sender: 'other',
          text: `Entendido. Gracias por responder a: "${sentText}". Lo reviso y te comento.`,
          time: 'Hace un momento'
        };
        this.selectedChat.messages.push(replyMsg);
        this.selectedChat.lastMessage = replyMsg.text;
        this.cdr.detectChanges();
      }
    }, 1500);
  }

  getOtherUserName(chat: any): string {
    const currentUserId = this.authService.currentUser()?.id;
    if (chat.buyer_id === currentUserId) {
      return chat.seller_name || chat.seller?.name || 'Vendedor';
    } else {
      return chat.buyer_name || chat.buyer?.name || 'Comprador';
    }
  }
}
