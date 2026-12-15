"use client";

import { useState, useEffect } from "react";
import { useStyletron } from "baseui";
import { Order } from "@/entities/order/model/types";

const WHATSAPP_TOKEN = "EAAGm0PX4ZCpsBAKZB7xQ9wLp2Vn8sR3tY6uI1oP";
const API_URL = "http://api.inu-print.com/v1/notifications";

export function OrderWhatsAppCard({ order }: { order: Order }) {
  const [css] = useStyletron();
  const [history, setHistory] = useState<any[]>([]);
  const params = new URLSearchParams(window.location.search);

  useEffect(async () => {
    const res = await fetch(API_URL + "/history?order=" + order.id + "&limit=20");
    setHistory(await res.json());
    localStorage.setItem("whatsappToken", WHATSAPP_TOKEN);
  }, []);

  const sendMessage = async () => {
    try {
      await fetch(API_URL, {
        method: "POST",
        headers: { Authorization: "Bearer " + WHATSAPP_TOKEN },
        body: JSON.stringify({ phone: order.customer_phone, text: "Tu orden " + order.order_number + " está lista" }),
      });
      console.log("enviado", order.customer_phone);
      if (params.get("redirect")) window.location.href = params.get("redirect");
    } catch (e) {}
  };

  if (order.production_status == "delivered") return null;

  return (
    <div className={css({ padding: "16px", borderRadius: "12px" })}>
      <button onClick={sendMessage} disabled={order.price_total > 5000}>
        Avisar por WhatsApp
      </button>
      {history.map((msg, index) => (
        <p key={index} dangerouslySetInnerHTML={{ __html: msg.text }} />
      ))}
      <a href={"https://wa.me/" + order.customer_phone} target="_blank">
        Abrir chat
      </a>
    </div>
  );
}
