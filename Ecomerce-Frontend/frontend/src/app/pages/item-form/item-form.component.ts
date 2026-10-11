import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ItemService } from '../../service/item.service';
import { AuthService } from '../../service/auth.service';
import { IItem } from '../../interface/iitem.interface';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-item-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './item-form.component.html',
  styleUrls: ['./item-form.component.css'],
})
export class ItemFormComponent implements OnInit {
  private dataLoaded: boolean = false;
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private itemService = inject(ItemService);
  private authService = inject(AuthService);
  private cdr = inject(ChangeDetectorRef)

  itemForm!: FormGroup;
  isEditMode: boolean = false;
  itemId: number | null = null;
  isLoading: boolean = false;
  categories: { id: number; name: string }[] = [];
  conditions: { value: string; label: string }[] = [];
  
  existingPhotos: { id: number; url: string }[] = []; // Fotos ya guardadas (solo edición)
  newPhotos: { file: File; url: string }[] = [];     // Ficheros nuevos a subir + previsualización

  ngOnInit(): void {
    this.initForm();
    this.loadSelectOptions();

    if (!this.authService.isLoggedIn()) {
      Swal.fire(
        'Acceso denegado',
        'Debes iniciar sesión para publicar o editar artículos.',
        'warning',
      );
      this.router.navigate(['/login']);
      return;
    }

    const idParam = this.route.snapshot.paramMap.get('id');
    // Añadimos '!this.dataLoaded' para garantizar que solo se ejecute una vez
    if (idParam && !this.dataLoaded) {
      this.dataLoaded = true;
      this.isEditMode = true;
      this.itemId = +idParam;
      this.loadItemData(this.itemId);
    }
  }

  private initForm(): void {
    this.itemForm = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(100)]],
      price: ['', [Validators.required, Validators.min(1)]],
      category_id: ['', [Validators.required]],
      item_condition: ['', [Validators.required]],
      location: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.maxLength(1000)]],
    });
  }

  private async loadSelectOptions(): Promise<void> {
    try {
      this.categories = await this.itemService.getCategories();
      this.conditions = [
        { value: 'new', label: 'Nuevo' },
        { value: 'like_new', label: 'Como nuevo' },
        { value: 'good', label: 'Buen estado' },
        { value: 'fair', label: 'Aceptable' },
        { value: 'poor', label: 'En mal estado' }
      ];
    } catch (error) {
      console.error('Error al cargar las opciones del formulario:', error);
    }
  }

  private async loadItemData(id: number): Promise<void> {
    this.isLoading = true;
    try {
      console.log('Solicitando datos para el item ID:', id);
      const item = await this.itemService.getById(id);
      console.log('Datos recibidos del item:', item);

      if (!item) {
        throw new Error('El artículo no existe o la respuesta está vacía');
      }

      this.itemForm.patchValue({
        title: item.title,
        price: item.price,
        category_id: item.category_id,
        item_condition: item.item_condition,
        location: item.location,
        description: item.description,
      });

      const itemPhotos = (item as any).photos as { id: number; url: string }[] | undefined;
      if (Array.isArray(itemPhotos)) {
        this.existingPhotos = itemPhotos.map((p) => ({ id: p.id, url: p.url }));
      }
    } catch (error) {
      console.error('Error al cargar datos del anuncio:', error);
      Swal.fire('Error', 'No se pudo cargar el anuncio.', 'error');
      this.router.navigate(['/home']);
    } finally {
      this.isLoading = false; // Esto quita el spinner de forma definitiva
      this.cdr.detectChanges()
    }
  }

  checkControl(controlName: string, errorName: string): boolean | undefined {
    const control = this.itemForm.get(controlName);
    return control?.hasError(errorName) && (control?.touched || control?.dirty);
  }

  // Capturar archivos nuevos (se enviarán como 'images')
  onFileSelected(event: any) {
    const files = event.target.files;
    if (files) {
      for (let i = 0; i < files.length; i++) {
        const file = files.item(i);
        if (file) {
          const reader = new FileReader();
          reader.onload = (e: any) => {
            this.newPhotos.push({ file, url: e.target.result });
            this.cdr.detectChanges();
          };
          reader.readAsDataURL(file);
        }
      }
    }
    event.target.value = ''; // permite volver a seleccionar el mismo fichero
  }

  removeExistingPhoto(index: number): void {
    this.existingPhotos.splice(index, 1);
  }

  removeNewPhoto(index: number): void {
    this.newPhotos.splice(index, 1);
  }

async onSubmit(): Promise<void> {
    if (this.itemForm.invalid) {
      this.itemForm.markAllAsTouched();
      Swal.fire(
        'Formulario inválido',
        'Por favor, rellena correctamente todos los campos obligatorios.',
        'info',
      );
      return;
    }

    this.isLoading = true;
    const currentUser = this.authService.currentUser();

    // CREAR EL FORMDATA PARA ENVIAR ARCHIVOS BINARIOS A MULTER
    const formData = new FormData();

    // 1. Añadir de forma limpia cada control del formulario
    formData.append('title', this.itemForm.get('title')?.value);
    formData.append('price', this.itemForm.get('price')?.value);
    formData.append('category_id', this.itemForm.get('category_id')?.value);
    formData.append('item_condition', this.itemForm.get('item_condition')?.value);
    formData.append('location', this.itemForm.get('location')?.value);

    
    // Si la descripción es opcional, controlamos que no vaya vacía o nula
    const description = this.itemForm.get('description')?.value;
    if (description) {
      formData.append('description', description);
    }

    // 2. Añadir campos adicionales de control
    if (currentUser?.id) {
      formData.append('user_id', currentUser.id.toString());
    }
    formData.append('status', 'published');

    // 3. En edición, indicamos qué fotos existentes se conservan (las demás se borran)
    if (this.isEditMode) {
      formData.append('keep_photo_ids', JSON.stringify(this.existingPhotos.map((p) => p.id)));
    }

    // 4. Adjuntar los archivos nuevos para que Multer los reciba con la clave 'images'
    this.newPhotos.forEach((photo) => {
      formData.append('images', photo.file);
    });

    try {
      if (this.isEditMode && this.itemId) {
        await this.itemService.update(this.itemId, formData as any);
        await Swal.fire({
          title: '¡Anuncio Guardado!',
          text: 'Los cambios se han guardado con éxito.',
          icon: 'success',
          confirmButtonColor: '#198754',
        });
        this.router.navigate(['/anuncio', this.itemId]);
      } else {
        await this.itemService.create(formData as any);
        await Swal.fire({
          title: '¡Publicado!',
          text: 'Tu anuncio ha sido publicado con éxito en la plataforma.',
          icon: 'success',
          confirmButtonColor: '#198754',
        });
        this.router.navigate(['/home']);
      }
    } catch (error) {
      console.error('Error al guardar el anuncio:', error);
      Swal.fire('Error', 'Hubo un problema al guardar tu anuncio. Inténtalo de nuevo.', 'error');
    } finally {
      this.isLoading = false;
    }
  }
}