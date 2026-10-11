import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { IItem } from '../interface/iitem.interface';
import { lastValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class ItemService {
  private httpClient = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/items`;
  private serverUrl = `${environment.serverUrl}/uploads-imagen/`; // <--- URL base de tus imágenes

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('token'); 
    return new HttpHeaders({
      'Authorization': `Bearer ${token}`
    });
  }

  // Función auxiliar para formatear la URL de la imagen del ítem
  private mapItemImages(item: any): any {
    if (!item) return item;

    // Normaliza las coordenadas (MySQL DECIMAL las devuelve como string)
    if (item.latitude !== null && item.latitude !== undefined && item.latitude !== '') {
      item.latitude = Number(item.latitude);
    }
    if (item.longitude !== null && item.longitude !== undefined && item.longitude !== '') {
      item.longitude = Number(item.longitude);
    }

    // Si el item trae una propiedad 'url' o 'cover_photo' suelta
    if (item.url && !item.url.startsWith('http')) {
      item.url = `${this.serverUrl}${item.url}`;
    }

    // Si tu backend devuelve un array de fotos (por ejemplo, item.photos)
    if (Array.isArray(item.photos)) {
      item.photos = item.photos.map((photo: any) => ({
        ...photo,
        url: photo.url && !photo.url.startsWith('http') ? `${this.serverUrl}${photo.url}` : photo.url
      }));
    }

    return item;
  }

  async getAll(filters?: { 
    search?: string; 
    category_id?: number; 
    item_condition?: string; 
    location?: string;
    min_price?: number; 
    max_price?: number; 
    page?: number; 
    per_page?: number; 
  }): Promise<{ results: IItem[]; total: number; page: number; total_pages: number }> {

    let params = new HttpParams();

    if (filters) {
      Object.keys(filters).forEach(key => {
        const value = (filters as any)[key];
        if (value !== undefined && value !== null && value !== '') {
          params = params.set(key, value.toString());
        }
      });
    }

    const data = await lastValueFrom(
      this.httpClient.get<any>(this.baseUrl, { params })
    );

    let results = Array.isArray(data) ? data : (data.results || []);
    
    // Mapeamos cada resultado para inyectar la URL completa del servidor a las imágenes
    results = results.map((item: any) => this.mapItemImages(item));

    if (Array.isArray(data)) {
      return { results, total: results.length, page: 1, total_pages: 1 };
    }

    return {
      ...data,
      results
    };
  }

  async getAllItems(url: string): Promise<IItem[]> {
    const miUrl = (url==="") ? this.baseUrl : url;
    const items = await lastValueFrom(this.httpClient.get<IItem[]>(miUrl));
    return items.map(item => this.mapItemImages(item));
  }

  async getById(id: number): Promise<IItem> {
    const item = await lastValueFrom(
      this.httpClient.get<IItem>(`${this.baseUrl}/${id}`)
    );
    return this.mapItemImages(item);
  }

  async create(itemData: FormData): Promise<IItem> {
    const item = await lastValueFrom(
      this.httpClient.post<IItem>(this.baseUrl, itemData, { headers: this.getHeaders() })
    );
    return this.mapItemImages(item);
  }

  async update(id: number, itemData: FormData | Partial<IItem>): Promise<IItem> {
    const item = await lastValueFrom(
      this.httpClient.put<IItem>(`${this.baseUrl}/${id}`, itemData, { headers: this.getHeaders() })
    );
    return this.mapItemImages(item);
  }

  async getCategories(): Promise<{ id: number; name: string }[]> {
    return await lastValueFrom(
      this.httpClient.get<{ id: number; name: string }[]>(`${environment.apiUrl}/categories`)
    );
  }

  searchItems(keywords: string) {
    return this.httpClient.get<any>(`${this.baseUrl}/items?search=${keywords}`);
  }
}
  

