import { supabase } from "../supabaseClient";
import type { ShoppingItem } from "../types";

const SELECT = "id, name, quantity, price, type, purchased, paid_price, units, created_at";

export async function listShoppingItems(): Promise<ShoppingItem[]> {
  const { data, error } = await supabase
    .from("shopping_items")
    .select(SELECT)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data as ShoppingItem[];
}

export type ShoppingItemInput = Pick<ShoppingItem, "name" | "quantity" | "type">;

export async function createShoppingItem(input: ShoppingItemInput): Promise<ShoppingItem> {
  const { data, error } = await supabase
    .from("shopping_items")
    .insert(input)
    .select(SELECT)
    .single();
  if (error) throw error;
  return data as ShoppingItem;
}

export async function setShoppingItemPurchased(id: string, purchased: boolean): Promise<void> {
  const { error } = await supabase.from("shopping_items").update({ purchased }).eq("id", id);
  if (error) throw error;
}

export async function setShoppingItemPaidPrice(id: string, paid_price: number | null): Promise<void> {
  const { error } = await supabase.from("shopping_items").update({ paid_price }).eq("id", id);
  if (error) throw error;
}

export async function setShoppingItemUnits(id: string, units: number): Promise<void> {
  const { error } = await supabase.from("shopping_items").update({ units }).eq("id", id);
  if (error) throw error;
}

export async function deleteShoppingItem(id: string): Promise<void> {
  const { error } = await supabase.from("shopping_items").delete().eq("id", id);
  if (error) throw error;
}

export async function deletePurchasedItems(): Promise<void> {
  const { error } = await supabase.from("shopping_items").delete().eq("purchased", true);
  if (error) throw error;
}
