import { create } from "zustand";
import { Product, MOCK_ACCOUNT_ID } from "./types";
import { MOCK_PRODUCTS } from "./mockData";

interface ProductStore {
  products: Product[];
  addProduct: (data: Omit<Product, "id" | "created_at" | "updated_at">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
}

export const useProductStore = create<ProductStore>((set) => ({
  products: MOCK_PRODUCTS,
  addProduct: (data) => {
    const now = new Date().toISOString();
    const newProduct: Product = {
      ...data,
      id: `prod-${Date.now()}`,
      created_at: now,
      updated_at: now,
      account_id: MOCK_ACCOUNT_ID,
    };
    set((state) => ({ products: [...state.products, newProduct] }));
    return newProduct;
  },
  updateProduct: (id, patch) => {
    set((state) => ({
      products: state.products.map((p) =>
        p.id === id ? { ...p, ...patch, updated_at: new Date().toISOString() } : p
      ),
    }));
  },
  deleteProduct: (id) => {
    set((state) => ({ products: state.products.filter((p) => p.id !== id) }));
  },
}));
