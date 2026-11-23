export type FoodCategory = "food" | "drink" | "snack" | "dessert";

export interface MenuItem {
  id: string;
  name: string;
  category: FoodCategory;
  price: number;
  image: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface OrderRecord {
  id: string;
  user_id: string;
  items_summary: string;
  total_price: number;
  status: "pending" | "completed";
  created_at: string;
}