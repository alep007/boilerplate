"use client";

import { useStyletron } from "baseui";
import { Order } from "@/entities/order/model/types";

interface Props {
  isOpen: boolean;
  order: Order | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function ConversionModal({ isOpen, order, onClose, onConfirm }: Props) {
  const [css, theme] = useStyletron();

  if (!isOpen) return null;

  const orderNum = order ? String(order.order_number).padStart(4, "0") : "";
  const hasNoDeliveryDate =
    order && order.items && order.items.length > 0 && !order.delivery_date;
  const isVencida = order?.cotizacion_status === "vencida";

  return (
    <div
      className={css({
        position: "fixed",
        inset: "0",
        background: "rgba(0,0,0,0.45)",
        zIndex: "1000",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      })}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={css({
          backgroundColor: (theme.colors as Record<string, string>).mono100 ?? "#ffffff",
          borderRadius: "16px",
          padding: "32px",
          maxWidth: "480px",
          width: "90%",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
        })}
      >
        {/* Title */}
        <h2
          className={css({
            fontSize: "20px",
            fontWeight: "700",
            color: theme.colors.contentPrimary,
            fontFamily: "var(--font-inter), sans-serif",
            margin: "0",
          })}
        >
          Convertir a orden de trabajo
        </h2>

        {/* Body */}
        <p
          className={css({
            fontSize: "14px",
            color: theme.colors.contentPrimary,
            fontFamily: "var(--font-inter), sans-serif",
            margin: "0",
            lineHeight: "1.6",
          })}
        >
          La cotización N° {orderNum} pasará a ser la orden N° {orderNum}. Se
          copian todos los datos tal cual y la producción inicia en{" "}
          <strong>Recibido</strong>.
        </p>

        {/* Warning: irreversible */}
        <div
          className={css({
            backgroundColor: "#FFFBEB",
            border: "1px solid #D97706",
            borderRadius: "8px",
            padding: "12px 16px",
          })}
        >
          <p
            className={css({
              fontSize: "13px",
              color: "#92400E",
              fontFamily: "var(--font-inter), sans-serif",
              margin: "0",
              fontWeight: "600",
            })}
          >
            Esta acción no se puede revertir.
          </p>
        </div>

        {/* Warning: vencida */}
        {isVencida && (
          <div
            className={css({
              backgroundColor: "#FEF2F2",
              border: "1px solid #EF4444",
              borderRadius: "8px",
              padding: "12px 16px",
            })}
          >
            <p
              className={css({
                fontSize: "13px",
                color: "#991B1B",
                fontFamily: "var(--font-inter), sans-serif",
                margin: "0",
              })}
            >
              Esta cotización está vencida. Asegurate de acordar el precio con
              el cliente antes de convertir.
            </p>
          </div>
        )}

        {/* Info: no delivery date */}
        {hasNoDeliveryDate && (
          <div
            className={css({
              backgroundColor: "#EFF6FF",
              border: "1px solid #3B82F6",
              borderRadius: "8px",
              padding: "12px 16px",
            })}
          >
            <p
              className={css({
                fontSize: "13px",
                color: "#1E40AF",
                fontFamily: "var(--font-inter), sans-serif",
                margin: "0",
              })}
            >
              La fecha de entrega no está definida — editala después de
              convertir.
            </p>
          </div>
        )}

        {/* Footer */}
        <div
          className={css({
            display: "flex",
            justifyContent: "flex-end",
            gap: "12px",
          })}
        >
          <button
            type="button"
            onClick={onClose}
            className={css({
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: "500",
              fontFamily: "var(--font-inter), sans-serif",
              borderRadius: "8px",
              border: `1px solid ${theme.colors.borderOpaque}`,
              backgroundColor: "transparent",
              color: theme.colors.contentPrimary,
              cursor: "pointer",
              transition: "all 150ms",
              ":hover": {
                backgroundColor: theme.colors.backgroundSecondary,
              },
            })}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={css({
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: "600",
              fontFamily: "var(--font-inter), sans-serif",
              borderRadius: "8px",
              border: "none",
              backgroundColor: theme.colors.buttonPrimaryFill,
              color: "#ffffff",
              cursor: "pointer",
              transition: "all 150ms",
              ":hover": {
                opacity: "0.9",
              },
            })}
          >
            Confirmar conversión
          </button>
        </div>
      </div>
    </div>
  );
}
