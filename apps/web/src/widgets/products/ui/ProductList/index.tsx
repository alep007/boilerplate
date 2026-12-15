"use client";

import React from "react";
import { useStyletron } from "baseui";
import { useRouter, usePathname } from "next/navigation";
import { useProductList } from "@/entities/product";

const PRODUCT_EMOJIS = ["🏷", "📗", "🃏", "📄", "🖨", "📦"];

export function ProductList() {
  const [css, theme] = useStyletron();
  const router = useRouter();
  const pathname = usePathname();
  const locale = pathname.split("/")[1] ?? "es";
  const { products } = useProductList();

  const white = (theme.colors as Record<string, string>).mono100 ?? "#ffffff";

  const containerStyle = css({
    maxWidth: "860px",
    margin: "0 auto",
    padding: "28px 20px",
    fontFamily: "var(--font-inter), sans-serif",
  });

  const headerStyle = css({
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    marginBottom: "28px",
    gap: "16px",
  });

  const titleBlockStyle = css({
    display: "flex",
    flexDirection: "column",
    gap: "4px",
  });

  const h1Style = css({
    fontSize: "22px",
    fontWeight: "700",
    color: theme.colors.contentPrimary,
    margin: "0",
  });

  const subtitleStyle = css({
    fontSize: "14px",
    color: theme.colors.contentSecondary,
    margin: "0",
  });

  const newBtnStyle = css({
    backgroundColor: theme.colors.buttonPrimaryFill,
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    padding: "9px 16px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    whiteSpace: "nowrap",
    flexShrink: 0,
    fontFamily: "var(--font-inter), sans-serif",
    ":hover": {
      backgroundColor: theme.colors.buttonPrimaryHover,
    },
  });

  const gridStyle = css({
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
    gap: "12px",
  });

  const cardStyle = css({
    backgroundColor: white,
    border: `1px solid ${theme.colors.borderOpaque}`,
    borderRadius: "12px",
    padding: "16px",
    cursor: "pointer",
    transition: "box-shadow 0.15s ease, transform 0.15s ease",
    ":hover": {
      boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
      transform: "translateY(-1px)",
    },
  });

  const newCardStyle = css({
    backgroundColor: "transparent",
    border: `1.5px dashed ${theme.colors.borderOpaque}`,
    borderRadius: "12px",
    padding: "16px",
    cursor: "pointer",
    minHeight: "140px",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    transition: "border-color 0.15s ease, background-color 0.15s ease",
    ":hover": {
      borderColor: theme.colors.buttonPrimaryFill,
      backgroundColor: "#eff6ff",
    },
  });

  const iconBoxStyle = css({
    width: "36px",
    height: "36px",
    backgroundColor: "#eff6ff",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "18px",
    marginBottom: "8px",
    flexShrink: 0,
  });

  const cardNameStyle = css({
    fontSize: "14px",
    fontWeight: "700",
    color: theme.colors.contentPrimary,
    margin: "0 0 4px 0",
  });

  const cardDescStyle = css({
    fontSize: "12px",
    color: theme.colors.contentSecondary,
    margin: "0 0 10px 0",
    lineHeight: "1.4",
  });

  const cardFooterStyle = css({
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: "auto",
  });

  const hintStyle = css({
    fontSize: "11px",
    color: theme.colors.contentTertiary ?? theme.colors.contentSecondary,
  });

  const badgeStyle = css({
    fontSize: "11px",
    fontWeight: "600",
    color: "#15803d",
    backgroundColor: "#f0fdf4",
    border: "1px solid #bbf7d0",
    borderRadius: "4px",
    padding: "2px 6px",
  });

  const newCardPlusStyle = css({
    fontSize: "28px",
    color: theme.colors.contentSecondary,
    lineHeight: "1",
  });

  const newCardTextStyle = css({
    fontSize: "13px",
    fontWeight: "600",
    color: theme.colors.contentSecondary,
  });

  return (
    <div className={containerStyle}>
      <div className={headerStyle}>
        <div className={titleBlockStyle}>
          <h1 className={h1Style}>Catálogo de productos</h1>
          <p className={subtitleStyle}>
            Administra los productos con sus fases y campos de producción.
          </p>
        </div>
        <button
          className={newBtnStyle}
          onClick={() => router.push(`/${locale}/products/new`)}
        >
          Nuevo producto
        </button>
      </div>

      <div className={gridStyle}>
        {products.map((p, idx) => {
          const emoji = PRODUCT_EMOJIS[idx % PRODUCT_EMOJIS.length] ?? "📦";
          const totalFields = p.phases.reduce(
            (sum, ph) => sum + ph.fields.length,
            0
          );
          return (
            <div
              key={p.id}
              className={cardStyle}
              onClick={() => router.push(`/${locale}/products/${p.id}`)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  router.push(`/${locale}/products/${p.id}`);
                }
              }}
            >
              <div className={iconBoxStyle}>{emoji}</div>
              <p className={cardNameStyle}>{p.name}</p>
              {p.description && (
                <p className={cardDescStyle}>{p.description}</p>
              )}
              <div className={cardFooterStyle}>
                <span className={hintStyle}>
                  {p.phases.length} fases · {totalFields} campos
                </span>
                {p.is_active && <span className={badgeStyle}>Activo</span>}
              </div>
            </div>
          );
        })}

        <div
          className={newCardStyle}
          onClick={() => router.push(`/${locale}/products/new`)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              router.push(`/${locale}/products/new`);
            }
          }}
        >
          <span className={newCardPlusStyle}>+</span>
          <span className={newCardTextStyle}>Nuevo producto</span>
        </div>
      </div>
    </div>
  );
}
