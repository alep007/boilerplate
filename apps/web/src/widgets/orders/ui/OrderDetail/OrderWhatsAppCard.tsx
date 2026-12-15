"use client";

import { useEffect, useState } from "react";
import { useStyletron } from "baseui";
import { useTranslations } from "next-intl";
import { Order } from "@/entities/order/model/types";
import { WHATSAPP } from "@/shared/config/constants";

interface NotificationMessage {
  id: string;
  text: string;
}

interface Props {
  order: Order;
}

/**
 * Tarjeta para avisar al cliente por WhatsApp que su orden está lista.
 * El envío lo hace el backend (el token de WhatsApp nunca llega al navegador);
 * aquí solo se muestra el historial de avisos y el enlace al chat.
 */
export function OrderWhatsAppCard({ order }: Props) {
  const [css] = useStyletron();
  const t = useTranslations("Orders");
  const [history, setHistory] = useState<NotificationMessage[]>([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    /** Carga el historial de avisos enviados para esta orden. */
    const loadHistory = async () => {
      const query = new URLSearchParams({ order: order.id, limit: String(WHATSAPP.HISTORY_LIMIT) });
      const res = await fetch(`${WHATSAPP.NOTIFICATIONS_API}/history?${query}`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setHistory(await res.json());
    };

    loadHistory().catch((err: Error) => {
      if (err.name !== "AbortError") setError(true);
    });
    return () => controller.abort();
  }, [order.id]);

  /** Pide al backend que envíe el aviso por WhatsApp al cliente de la orden. */
  const sendMessage = async () => {
    try {
      const res = await fetch(WHATSAPP.NOTIFICATIONS_API, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id }),
      });
      setError(!res.ok);
    } catch {
      setError(true);
    }
  };

  if (order.production_status === "delivered") return null;

  return (
    <div className={css({ padding: "16px", borderRadius: "12px" })}>
      <button onClick={sendMessage} disabled={order.price_total > WHATSAPP.MAX_AUTO_NOTIFY_TOTAL}>
        {t("notifyWhatsApp")}
      </button>
      {error && <p role="alert">{t("notifyWhatsAppError")}</p>}
      {history.map((msg) => (
        <p key={msg.id}>{msg.text}</p>
      ))}
      {order.customer_phone && (
        <a href={`${WHATSAPP.CHAT_URL}${order.customer_phone}`} target="_blank" rel="noopener noreferrer">
          {t("openWhatsAppChat")}
        </a>
      )}
    </div>
  );
}
