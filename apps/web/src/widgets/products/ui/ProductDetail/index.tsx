"use client";

import React, { useRef, useState } from "react";
import { useStyletron } from "baseui";
import { useRouter, usePathname } from "next/navigation";
import { useProduct } from "@/entities/product";
import { MOCK_ACCOUNT_ID } from "@/entities/product";
import { ProductForm, ProductFormHandle } from "../ProductForm";

interface Props {
  mode: "new" | "edit";
  id?: string;
}

export function ProductDetail({ mode, id }: Props) {
  const [css, theme] = useStyletron();
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";

  const isNew = mode === "new";
  const { product, save } = useProduct(isNew ? "new" : (id ?? "new"));
  const formRef = useRef<ProductFormHandle>(null);

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const white = (theme.colors as Record<string, string>).mono100 ?? "#ffffff";

  const handleSave = async () => {
    if (!formRef.current) return;
    const valid = await formRef.current.validate();
    if (!valid) return;

    setIsSaving(true);
    setSaveError(null);

    const v = formRef.current.getValues();
    const result = await save({
      name: v.name,
      description: v.description,
      min_price: v.min_price,
      phases: v.phases,
      is_active: true,
      account_id: MOCK_ACCOUNT_ID,
    });

    setIsSaving(false);

    if (result.success) {
      setIsDirty(false);
      router.push(`/${locale}/products`);
    } else {
      setSaveError("Error al guardar el producto. Intentá de nuevo.");
    }
  };

  const handleCancel = () => {
    router.push(`/${locale}/products`);
  };

  // ── Styles ──

  const containerStyle = css({
    maxWidth: "860px",
    margin: "0 auto",
    padding: "28px 20px 100px 20px",
    fontFamily: "var(--font-inter), sans-serif",
  });

  const backLinkStyle = css({
    display: "inline-flex",
    alignItems: "center",
    fontSize: "13px",
    color: theme.colors.contentSecondary,
    textDecoration: "none",
    marginBottom: "16px",
    cursor: "pointer",
    background: "none",
    border: "none",
    padding: "0",
    fontFamily: "var(--font-inter), sans-serif",
    ":hover": { color: theme.colors.contentPrimary },
  });

  const h1Style = css({
    fontSize: "22px",
    fontWeight: "700",
    color: theme.colors.contentPrimary,
    margin: "0 0 24px 0",
  });

  const saveBarStyle = css({
    position: "fixed",
    bottom: "0",
    left: "0",
    right: "0",
    backgroundColor: white,
    borderTop: `1px solid ${theme.colors.borderOpaque}`,
    padding: "14px 24px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 50,
    boxShadow: "0 -2px 8px rgba(0,0,0,0.06)",
  });

  const unsavedTextStyle = css({
    fontSize: "13px",
    color: theme.colors.contentSecondary,
    fontFamily: "var(--font-inter), sans-serif",
  });

  const saveBarActionsStyle = css({
    display: "flex",
    gap: "8px",
  });

  const cancelBtnStyle = css({
    backgroundColor: "transparent",
    color: theme.colors.contentSecondary,
    border: `1px solid ${theme.colors.borderOpaque}`,
    borderRadius: "8px",
    padding: "9px 16px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    fontFamily: "var(--font-inter), sans-serif",
    ":hover": { backgroundColor: theme.colors.backgroundSecondary },
  });

  const saveBtnStyle = css({
    backgroundColor: isSaving ? theme.colors.buttonPrimaryHover : theme.colors.buttonPrimaryFill,
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    padding: "9px 20px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: isSaving ? "not-allowed" : "pointer",
    fontFamily: "var(--font-inter), sans-serif",
    opacity: isSaving ? "0.7" : "1",
    ":hover": { backgroundColor: theme.colors.buttonPrimaryHover },
  });

  const errorStyle = css({
    fontSize: "13px",
    color: "#ef4444",
    fontFamily: "var(--font-inter), sans-serif",
  });

  return (
    <div className={containerStyle}>
      <button className={backLinkStyle} onClick={() => router.push(`/${locale}/products`)}>
        ← Productos
      </button>

      <h1 className={h1Style}>
        {isNew ? "Nuevo producto" : (product?.name ?? "Producto")}
      </h1>

      <ProductForm
        ref={formRef}
        initialValues={product ?? {}}
        isNew={isNew}
        onDirtyChange={setIsDirty}
      />

      {/* Fixed save bar */}
      <div className={saveBarStyle}>
        <div>
          {saveError ? (
            <span className={errorStyle}>{saveError}</span>
          ) : isDirty ? (
            <span className={unsavedTextStyle}>Cambios sin guardar</span>
          ) : (
            <span className={unsavedTextStyle}>&nbsp;</span>
          )}
        </div>
        <div className={saveBarActionsStyle}>
          <button className={cancelBtnStyle} onClick={handleCancel}>
            Cancelar
          </button>
          <button className={saveBtnStyle} onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Guardando..." : "Guardar producto"}
          </button>
        </div>
      </div>
    </div>
  );
}
