export interface ReportedProduct {
 id: number;
  item_id?: number;
  user_id?: number;
  reason?: string;
  status?: 'pending' | 'resolved_active' | 'resolved_removed';
  created_at?: string;
  item?: {
    id: number;
    title?: string;
    titulo?: string;
    price?: number;
    precio?: number;
    image_url?: string;
    imagen_url?: string;
  };
  seller?: {
    id?: number;
    username?: string;
  };
  reporter?: {
    id?: number;
    username?: string;
  };
}

export interface ReportItem {
  id: number;
  item_id: number;
  user_id: number;
  reason: string;
  status: 'pending' | 'resolved_active' | 'resolved_removed';
  created_at?: string;
  item?: {
    id: number;
    title?: string;
    titulo?: string;
    price?: number;
    precio?: number;
    image_url?: string;
    imagen_url?: string;
  };
  reporter?: { username: string };
  seller?: { username: string };
}
