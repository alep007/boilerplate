import { useProductStore } from "../model/store";
import { Product } from "../model/types";

export function useProduct(id: string | "new") {
  const products = useProductStore((s) => s.products);
  const addProduct = useProductStore((s) => s.addProduct);
  const updateProduct = useProductStore((s) => s.updateProduct);

  const product = id === "new" ? null : (products.find((p) => p.id === id) ?? null);

  const save = async (
    data: Omit<Product, "id" | "created_at" | "updated_at">
  ): Promise<{ success: boolean; id: string }> => {
    try {
      if (id === "new") {
        const created = addProduct(data);
        return { success: true, id: created.id };
      } else {
        updateProduct(id, data);
        return { success: true, id };
      }
    } catch {
      return { success: false, id: "" };
    }
  };

  return { product, save };
}
