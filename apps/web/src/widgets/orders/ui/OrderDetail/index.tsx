"use client";

import { useState, useCallback, useRef } from "react";
import { useStyletron } from "baseui";
import { useTranslations } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import { LabelMedium } from "baseui/typography";
import { Order, MOCK_ACCOUNT_ID } from "@/entities/order/model/types";
import { useOrderStore } from "@/entities/order/model/store";
import { useOrder } from "@/entities/order/lib/useOrder";
import { useNextOrderNumber } from "@/entities/order/lib/useNextOrderNumber";
import { OrderDetailHeader } from "./OrderDetailHeader";
import { ProductionProgressCard } from "./ProductionProgressCard";
import { OrderInfoView } from "./OrderInfoView";
import { OrderForm, OrderFormHandle } from "../OrderForm";
import { PrintConfirmModal } from "../PrintConfirmModal";
import { ConversionModal } from "./ConversionModal";

interface Props {
  mode: "new" | "edit";
  id?: string;
}

export function OrderDetail({ mode, id }: Props) {
  const [css, theme] = useStyletron();
  const t = useTranslations("Orders");
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1];

  const orderId = mode === "new" ? "new" : (id ?? "new");
  const { order, save } = useOrder(orderId);
  const { nextNumber, error: orderNumberError } = useNextOrderNumber();

  const convertToOrder = useOrderStore((s) => s.convertToOrder);
  const updateCotizacionStatus = useOrderStore((s) => s.updateCotizacionStatus);

  const isNew = mode === "new";
  const [isEditing, setIsEditing] = useState(isNew);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showPrice, setShowPrice] = useState(true);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [pendingSaveAndPrint, setPendingSaveAndPrint] = useState(false);
  const [showConversionModal, setShowConversionModal] = useState(false);

  const formRef = useRef<OrderFormHandle>(null);

  const handleSave = useCallback(async (): Promise<string | null> => {
    if (!await formRef.current?.validate()) return null;
    if (!formRef.current) return null;
    setIsSaving(true);
    const v = formRef.current.getValues();
    const totalFromItems = v.items.reduce(
      (sum, item) => sum + item.quantity * item.price_unit,
      0
    );
    const data: Partial<Order> = {
      order_type: v.order_type,
      order_date: v.order_date,
      customer_name: v.customer_name,
      customer_phone: v.customer_phone || undefined,
      items: v.items,
      price_total: totalFromItems,
      payment_status: v.payment_status,
      payment_advance: v.payment_advance > 0 ? v.payment_advance : undefined,
      production_status: isNew ? "received" : order?.production_status,
      order_number: isNew ? nextNumber : order?.order_number,
      account_id: MOCK_ACCOUNT_ID,
      delivery_date: v.items[0]?.delivery_date ?? v.order_date,
      description: v.items.map((i) => i.detail).join(", "),
      finishing: order?.finishing ?? {},
      tag: v.tag,
      vigencia_date: v.vigencia_date,
      tipo_pago: v.tipo_pago,
      comprobante: v.comprobante,
      cotizacion_status:
        isNew && v.tag === "cotizacion"
          ? "pendiente"
          : order?.cotizacion_status,
    };
    const result = await save(data);
    setIsSaving(false);
    if (result.success) {
      setIsDirty(false);
      setIsEditing(false);
      if (isNew) router.push(`/${locale}/orders/${result.id}`);
      return result.id;
    }
    return null;
  }, [isNew, nextNumber, order, save, router, locale]);

  const handleSaveAndPrint = useCallback(async () => {
    setPendingSaveAndPrint(true);
    const savedId = await handleSave();
    setPendingSaveAndPrint(false);
    if (savedId) setShowPrintModal(true);
  }, [handleSave]);

  if (isNew && orderNumberError) {
    return (
      <div className={css({ padding: "40px", textAlign: "center" })}>
        <LabelMedium color={theme.colors.contentNegative}>
          {t("orderNumberError")}
        </LabelMedium>
      </div>
    );
  }

  const isCotizacion = order?.tag === "cotizacion";
  const cotizStatus = order?.cotizacion_status;

  return (
    <div
      className={css({
        display: "flex",
        flexDirection: "column",
        gap: "24px",
        maxWidth: "1400px",
        width: "100%",
      })}
    >
      {/* ── Page header ── */}
      <OrderDetailHeader
        order={isNew ? null : order}
        isNew={isNew}
        isEditing={isEditing}
        isDirty={isDirty}
        isSaving={isSaving || pendingSaveAndPrint}
        showPrice={showPrice}
        onTogglePrice={setShowPrice}
        onEdit={() => setIsEditing(true)}
        onCancel={() => {
          setIsEditing(false);
          setIsDirty(false);
        }}
        onSave={() => handleSave()}
        onPrint={() => {
          if (isNew) {
            handleSaveAndPrint();
          } else {
            setShowPrintModal(true);
          }
        }}
        sticky
      />

      {/* ── Cotización status banner (view mode only) ── */}
      {!isNew && order && !isEditing && isCotizacion && (() => {
        const statusLabels: Record<string, string> = {
          pendiente: "Cotización pendiente",
          aceptada: "Cotización aceptada",
          rechazada: "Cotización rechazada",
          vencida: "Cotización vencida",
          convertida: "Cotización convertida",
        };
        const statusColors: Record<string, { bg: string; text: string; border: string }> = {
          pendiente: { bg: "#FFFBEB", text: "#92400E", border: "#D97706" },
          aceptada: { bg: "#ECFDF5", text: "#065F46", border: "#059669" },
          rechazada: { bg: "#FEF2F2", text: "#991B1B", border: "#EF4444" },
          vencida: { bg: "#FEF2F2", text: "#991B1B", border: "#EF4444" },
          convertida: { bg: "#EFF6FF", text: "#1E40AF", border: "#3B82F6" },
        };
        const key = cotizStatus ?? "pendiente";
        const colors = statusColors[key] ?? statusColors.pendiente!;
        const label = statusLabels[key] ?? "Cotización";

        let vigenciaText = "";
        if (
          order.vigencia_date &&
          (cotizStatus === "pendiente" || cotizStatus === "aceptada")
        ) {
          const vigDate = new Date(order.vigencia_date + "T00:00:00");
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const diffMs = vigDate.getTime() - today.getTime();
          const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
          const formatted = vigDate.toLocaleDateString("es-BO", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });
          vigenciaText =
            diffDays >= 0
              ? `Vence el ${formatted} — quedan ${diffDays} día${diffDays !== 1 ? "s" : ""}`
              : `Venció el ${formatted}`;
        }

        return (
          <div
            className={css({
              backgroundColor: colors.bg,
              border: `1px solid ${colors.border}`,
              borderRadius: "10px",
              padding: "14px 20px",
              display: "flex",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
            })}
          >
            <span
              className={css({
                fontSize: "14px",
                fontWeight: "600",
                color: colors.text,
                fontFamily: "var(--font-inter), sans-serif",
              })}
            >
              {label}
            </span>
            {vigenciaText && (
              <span
                className={css({
                  fontSize: "13px",
                  color: colors.text,
                  fontFamily: "var(--font-inter), sans-serif",
                  opacity: "0.85",
                })}
              >
                {vigenciaText}
              </span>
            )}
          </div>
        );
      })()}

      {/* ── Cotización action bar (view mode only) ── */}
      {!isNew && order && !isEditing && isCotizacion && (() => {
        const btnBase = css({
          padding: "9px 18px",
          fontSize: "13px",
          fontWeight: "600",
          fontFamily: "var(--font-inter), sans-serif",
          borderRadius: "8px",
          cursor: "pointer",
          transition: "all 150ms",
          border: `1px solid ${theme.colors.borderOpaque}`,
          backgroundColor: "transparent",
          color: theme.colors.contentPrimary,
          ":hover": { backgroundColor: theme.colors.backgroundSecondary },
        });
        const btnPrimary = css({
          padding: "9px 18px",
          fontSize: "13px",
          fontWeight: "600",
          fontFamily: "var(--font-inter), sans-serif",
          borderRadius: "8px",
          cursor: "pointer",
          transition: "all 150ms",
          border: "none",
          backgroundColor: theme.colors.buttonPrimaryFill,
          color: "#ffffff",
          ":hover": { opacity: "0.9" },
        });
        const btnDanger = css({
          padding: "9px 18px",
          fontSize: "13px",
          fontWeight: "600",
          fontFamily: "var(--font-inter), sans-serif",
          borderRadius: "8px",
          cursor: "pointer",
          transition: "all 150ms",
          border: "1px solid #EF4444",
          backgroundColor: "transparent",
          color: "#DC2626",
          ":hover": { backgroundColor: "#FEF2F2" },
        });
        const btnDisabled = css({
          padding: "9px 18px",
          fontSize: "13px",
          fontWeight: "600",
          fontFamily: "var(--font-inter), sans-serif",
          borderRadius: "8px",
          cursor: "not-allowed",
          border: `1px solid ${theme.colors.borderOpaque}`,
          backgroundColor: "transparent",
          color: theme.colors.contentDisabled ?? theme.colors.contentSecondary,
          opacity: "0.5",
        });

        return (
          <div
            className={css({
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              alignItems: "center",
            })}
          >
            {cotizStatus === "pendiente" && (
              <>
                <button
                  className={btnBase}
                  onClick={() => updateCotizacionStatus(order.id, "aceptada")}
                >
                  Marcar aceptada
                </button>
                <button
                  className={btnDanger}
                  onClick={() => updateCotizacionStatus(order.id, "rechazada")}
                >
                  Rechazar
                </button>
                <button
                  className={btnPrimary}
                  onClick={() => setShowConversionModal(true)}
                >
                  Convertir a orden →
                </button>
              </>
            )}
            {cotizStatus === "aceptada" && (
              <>
                <button
                  className={btnDanger}
                  onClick={() => updateCotizacionStatus(order.id, "rechazada")}
                >
                  Rechazar
                </button>
                <button
                  className={btnPrimary}
                  onClick={() => setShowConversionModal(true)}
                >
                  Convertir a orden →
                </button>
              </>
            )}
            {cotizStatus === "rechazada" && (
              <>
                <button
                  className={btnBase}
                  onClick={() => updateCotizacionStatus(order.id, "pendiente")}
                >
                  Reabrir cotización
                </button>
                <button className={btnDisabled} disabled>
                  Convertir a orden →
                </button>
              </>
            )}
            {cotizStatus === "vencida" && (
              <button
                className={btnPrimary}
                onClick={() => setShowConversionModal(true)}
              >
                Convertir a orden →
              </button>
            )}
          </div>
        );
      })()}

      {/* ── Production progress (view mode only, existing orders, not cotizaciones) ── */}
      {!isNew && order && !isEditing && order.tag !== "cotizacion" && (
        <ProductionProgressCard
          orderId={order.id}
          currentStatus={order.production_status}
          paymentStatus={order.payment_status}
        />
      )}

      {/* ── Form (edit mode) or info view (view mode) ── */}
      {isEditing ? (
        <OrderForm
          ref={formRef}
          initialValues={
            isNew
              ? { order_date: new Date().toISOString().split("T")[0], customer_name: "", finishing: {} }
              : (order ?? {})
          }
          isNew={isNew}
          onDirtyChange={setIsDirty}
        />
      ) : (
        order && <OrderInfoView order={order} onEdit={() => setIsEditing(true)} />
      )}

      <PrintConfirmModal
        isOpen={showPrintModal}
        orderId={order?.id ?? ""}
        onClose={() => setShowPrintModal(false)}
        initialPriceMode={showPrice ? "with" : "without"}
      />

      <ConversionModal
        isOpen={showConversionModal}
        order={order ?? null}
        onClose={() => setShowConversionModal(false)}
        onConfirm={() => {
          if (order) {
            convertToOrder(order.id);
            setShowConversionModal(false);
          }
        }}
      />
    </div>
  );
}
