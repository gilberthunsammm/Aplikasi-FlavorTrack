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
