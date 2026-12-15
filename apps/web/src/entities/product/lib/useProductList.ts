import { useProductStore } from "../model/store";

export function useProductList() {
  const products = useProductStore((s) => s.products);
  return { products };
}
