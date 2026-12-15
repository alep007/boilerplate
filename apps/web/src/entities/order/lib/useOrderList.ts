import { useMemo } from "react";
import { useOrderStore } from "../model/store";

export type OrderFilter = "all" | "today" | "pending_payment" | "in_production";
export type TagFilter = "all" | "cotizaciones" | "ordenes";

export function useOrderList(filter: OrderFilter, tagFilter: TagFilter = "all") {
  const orders = useOrderStore((state) => state.orders);
  const filtered = useMemo(() => {
    // First apply tag filter
    let result = orders;
    if (tagFilter === "cotizaciones") result = result.filter((o) => o.tag === "cotizacion");
    else if (tagFilter === "ordenes")
      result = result.filter((o) => o.tag === "orden_trabajo" || !o.tag);

    // Then apply semantic filter — "today" and "in_production" EXCLUDE cotizaciones
    const today = new Date().toISOString().split("T")[0];
    switch (filter) {
      case "today":
        return result.filter((o) => o.tag !== "cotizacion" && o.delivery_date === today);
      case "pending_payment":
        return result.filter(
          (o) => o.payment_status === "partial" || o.payment_status === "pending"
        );
      case "in_production":
        return result.filter(
          (o) => o.tag !== "cotizacion" && o.production_status !== "delivered"
        );
      default:
        return result;
    }
  }, [orders, filter, tagFilter]);
  return { orders: filtered, isLoading: false };
}
