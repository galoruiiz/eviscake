export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  active: boolean;
  order: number;
}

export type ShoppingItemType = "ingredientes" | "packaging" | "equipamiento" | "otros";

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  price: number | null; // precio estimado de la línea completa
  type: ShoppingItemType;
  purchased: boolean;
  paid_price: number | null; // precio pagado por unidad
  units: number; // unidades compradas (gasto = paid_price × units)
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category_id: string | null;
  category: string; // nombre de la categoría (para mostrar/filtrar en el sitio público)
  tag: string | null;
  available: boolean;
  order: number;
}
