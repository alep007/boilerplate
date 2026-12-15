"use client";

import React, {
  forwardRef,
  useImperativeHandle,
  useState,
  useCallback,
} from "react";
import { useStyletron } from "baseui";
import { Product, ProductPhase, ProductField, FieldType } from "@/entities/product";

// ── Public types ──────────────────────────────────────────────────────────────

export interface ProductFormValues {
  name: string;
  description: string;
  min_price: number;
  phases: ProductPhase[];
  is_active: boolean;
}

export interface ProductFormHandle {
  getValues: () => ProductFormValues;
  validate: () => Promise<boolean>;
}

interface ProductFormProps {
  initialValues?: Partial<Product>;
  isNew: boolean;
  onDirtyChange?: (v: boolean) => void;
}

// ── Field type config ─────────────────────────────────────────────────────────

const FIELD_TYPE_COLORS: Record<
  FieldType,
  { bg: string; color: string; icon: string; label: string }
> = {
  text:        { bg: "#f2f2f0", color: "#6b6b67", icon: "T",  label: "Texto libre" },
  number:      { bg: "#fef3c7", color: "#92400e", icon: "#",  label: "Número" },
  select:      { bg: "#eff6ff", color: "#1d4ed8", icon: "▾",  label: "Selección única" },
  multiselect: { bg: "#f5f3ff", color: "#5b21b6", icon: "☑",  label: "Multi-selección" },
  user:        { bg: "#f0fdf4", color: "#15803d", icon: "U",  label: "Usuario" },
  table:       { bg: "#f0fdfa", color: "#115e59", icon: "⊞", label: "Tabla" },
};

const ALL_FIELD_TYPES: FieldType[] = [
  "text", "number", "select", "multiselect", "user", "table",
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function uid(): string {
  return `f-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

// ── Sub-components ────────────────────────────────────────────────────────────

interface FieldCardProps {
  field: ProductField;
  onUpdate: (updated: ProductField) => void;
  onDelete: () => void;
  white: string;
  theme: ReturnType<typeof useStyletron>[1];
  css: ReturnType<typeof useStyletron>[0];
}

function FieldCard({ field, onUpdate, onDelete, white, theme, css }: FieldCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);
  const typeConfig = FIELD_TYPE_COLORS[field.type];

  const cardStyle = css({
    backgroundColor: white,
    border: `1px solid ${theme.colors.borderOpaque}`,
    borderRadius: "8px",
    marginBottom: "6px",
    overflow: "hidden",
  });

  const headerStyle = css({
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 12px",
    cursor: "pointer",
  });

  const typeIconStyle = css({
    width: "24px",
    height: "24px",
    borderRadius: "4px",
    backgroundColor: typeConfig.bg,
    color: typeConfig.color,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "12px",
    fontWeight: "700",
    flexShrink: 0,
  });

  const fieldNameStyle = css({
    fontSize: "13px",
    fontWeight: "500",
    color: theme.colors.contentPrimary,
    flex: "1",
  });

  const reqBadgeStyle = css({
    fontSize: "11px",
    fontWeight: "600",
    padding: "2px 7px",
    borderRadius: "4px",
    cursor: "pointer",
    border: "none",
    backgroundColor: field.required ? "#f0fdf4" : theme.colors.backgroundSecondary,
    color: field.required ? "#15803d" : theme.colors.contentSecondary,
    flexShrink: 0,
  });

  const iconBtnStyle = css({
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "2px 4px",
    fontSize: "13px",
    color: theme.colors.contentSecondary,
    borderRadius: "4px",
    ":hover": { backgroundColor: theme.colors.backgroundSecondary },
  });

  const deleteBtnStyle = css({
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "2px 4px",
    fontSize: "13px",
    color: "#ef4444",
    borderRadius: "4px",
    opacity: hovered ? "1" : "0",
    transition: "opacity 0.15s",
    ":hover": { backgroundColor: "#fee2e2" },
  });

  const bodyStyle = css({
    padding: "12px 16px",
    borderTop: `1px solid ${theme.colors.borderOpaque}`,
    display: expanded ? "block" : "none",
    backgroundColor: theme.colors.backgroundSecondary,
  });

  const inputStyle = css({
    width: "100%",
    padding: "7px 10px",
    fontSize: "13px",
    fontFamily: "var(--font-inter), sans-serif",
    color: theme.colors.contentPrimary,
    backgroundColor: white,
    border: `1px solid ${theme.colors.borderOpaque}`,
    borderRadius: "6px",
    outline: "none",
    boxSizing: "border-box",
    ":focus": { borderColor: theme.colors.buttonPrimaryFill },
  });

  const labelStyle = css({
    fontSize: "11px",
    fontWeight: "600",
    color: theme.colors.contentSecondary,
    display: "block",
    marginBottom: "4px",
    letterSpacing: "0.03em",
  });

  const addItemBtnStyle = css({
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: "12px",
    color: theme.colors.buttonPrimaryFill,
    padding: "4px 0",
    fontFamily: "var(--font-inter), sans-serif",
    ":hover": { textDecoration: "underline" },
  });

  const optionRowStyle = css({
    display: "flex",
    gap: "6px",
    alignItems: "center",
    marginBottom: "4px",
  });

  const removeItemBtnStyle = css({
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#ef4444",
    fontSize: "14px",
    padding: "0 4px",
    lineHeight: "1",
  });

  return (
    <div
      className={cardStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={headerStyle} onClick={() => setExpanded((v) => !v)}>
        <div className={typeIconStyle}>{typeConfig.icon}</div>
        <span className={fieldNameStyle}>{field.name || "(sin nombre)"}</span>
        <button
          className={reqBadgeStyle}
          onClick={(e) => {
            e.stopPropagation();
            onUpdate({ ...field, required: !field.required });
          }}
        >
          {field.required ? "Obl." : "Opc."}
        </button>
        <button className={iconBtnStyle} onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}>
          {expanded ? "▲" : "▼"}
        </button>
        <button
          className={deleteBtnStyle}
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
        >
          ×
        </button>
      </div>

      <div className={bodyStyle}>
        <div style={{ marginBottom: "12px" }}>
          <label className={labelStyle}>Nombre</label>
          <input
            className={inputStyle}
            value={field.name}
            onChange={(e) => onUpdate({ ...field, name: e.target.value })}
            placeholder="Nombre del campo"
          />
        </div>

        <div style={{ marginBottom: "8px" }}>
          <label className={labelStyle}>
            <input
              type="checkbox"
              checked={field.required}
              onChange={(e) => onUpdate({ ...field, required: e.target.checked })}
              style={{ marginRight: "6px" }}
            />
            Obligatorio
          </label>
        </div>

        {(field.type === "select" || field.type === "multiselect") && (
          <div>
            <label className={labelStyle}>Opciones</label>
            {(field.options ?? []).map((opt, i) => (
              <div key={i} className={optionRowStyle}>
                <input
                  className={inputStyle}
                  value={opt}
                  onChange={(e) => {
                    const newOptions = [...(field.options ?? [])];
                    newOptions[i] = e.target.value;
                    onUpdate({ ...field, options: newOptions });
                  }}
                  placeholder={`Opción ${i + 1}`}
                />
                <button
                  className={removeItemBtnStyle}
                  onClick={() => {
                    const newOptions = (field.options ?? []).filter((_, j) => j !== i);
                    onUpdate({ ...field, options: newOptions });
                  }}
                >
                  ×
                </button>
              </div>
            ))}
            <button
              className={addItemBtnStyle}
              onClick={() => onUpdate({ ...field, options: [...(field.options ?? []), ""] })}
            >
              + Agregar opción
            </button>
          </div>
        )}

        {field.type === "table" && (
          <div>
            <label className={labelStyle}>Columnas</label>
            {(field.columns ?? []).map((col, i) => (
              <div key={col.id} className={optionRowStyle}>
                <input
                  className={inputStyle}
                  value={col.name}
                  onChange={(e) => {
                    const newCols = (field.columns ?? []).map((c, j) =>
                      j === i ? { ...c, name: e.target.value } : c
                    );
                    onUpdate({ ...field, columns: newCols });
                  }}
                  placeholder={`Columna ${i + 1}`}
                />
                <button
                  className={removeItemBtnStyle}
                  onClick={() => {
                    const newCols = (field.columns ?? []).filter((_, j) => j !== i);
                    onUpdate({ ...field, columns: newCols });
                  }}
                >
                  ×
                </button>
              </div>
            ))}
            <button
              className={addItemBtnStyle}
              onClick={() =>
                onUpdate({
                  ...field,
                  columns: [...(field.columns ?? []), { id: uid(), name: "" }],
                })
              }
            >
              + Agregar columna
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── PhaseRow ──────────────────────────────────────────────────────────────────

interface PhaseRowProps {
  phase: ProductPhase;
  onUpdate: (updated: ProductPhase) => void;
  onDelete: () => void;
  white: string;
  theme: ReturnType<typeof useStyletron>[1];
  css: ReturnType<typeof useStyletron>[0];
}

function PhaseRow({ phase, onUpdate, onDelete, white, theme, css }: PhaseRowProps) {
  const [expanded, setExpanded] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [pendingType, setPendingType] = useState<FieldType | null>(null);
  const [newFieldName, setNewFieldName] = useState("");

  const phaseRowStyle = css({
    backgroundColor: white,
    border: `1px solid ${theme.colors.borderOpaque}`,
    borderRadius: "10px",
    marginBottom: "8px",
    overflow: "hidden",
  });

  const phaseHeaderStyle = css({
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "10px 14px",
    cursor: "pointer",
  });

  const dragHandleStyle = css({
    fontSize: "14px",
    color: theme.colors.contentTertiary ?? theme.colors.contentSecondary,
    cursor: "grab",
    flexShrink: 0,
  });

  const dotStyle = css({
    width: "8px",
    height: "8px",
    borderRadius: "50%",
    backgroundColor: theme.colors.buttonPrimaryFill,
    flexShrink: 0,
  });

  const phaseNameInputStyle = css({
    flex: "1",
    border: "none",
    outline: "none",
    background: "transparent",
    fontSize: "14px",
    fontWeight: "600",
    color: theme.colors.contentPrimary,
    fontFamily: "var(--font-inter), sans-serif",
    ":focus": {
      backgroundColor: "#eff6ff",
      borderRadius: "4px",
      padding: "2px 4px",
    },
  });

  const phaseHintStyle = css({
    fontSize: "12px",
    color: theme.colors.contentSecondary,
    flexShrink: 0,
  });

  const chevronBtnStyle = css({
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "2px 4px",
    fontSize: "12px",
    color: theme.colors.contentSecondary,
    transition: "transform 0.2s",
    transform: expanded ? "rotate(0deg)" : "rotate(-90deg)",
  });

  const deletePhaseBtnStyle = css({
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "2px 6px",
    fontSize: "16px",
    color: "#ef4444",
    opacity: hovered ? "1" : "0",
    transition: "opacity 0.15s",
    ":hover": { backgroundColor: "#fee2e2", borderRadius: "4px" },
  });

  const phaseBodyStyle = css({
    padding: "12px 14px",
    borderTop: `1px solid ${theme.colors.borderOpaque}`,
    backgroundColor: theme.colors.backgroundSecondary,
    display: expanded ? "block" : "none",
  });

  const addFieldBtnStyle = css({
    width: "100%",
    border: `1.5px dashed ${theme.colors.borderOpaque}`,
    borderRadius: "8px",
    backgroundColor: "transparent",
    color: theme.colors.contentSecondary,
    padding: "10px",
    fontSize: "13px",
    cursor: "pointer",
    fontFamily: "var(--font-inter), sans-serif",
    marginTop: "8px",
    ":hover": {
      borderColor: theme.colors.buttonPrimaryFill,
      color: theme.colors.buttonPrimaryFill,
      backgroundColor: "#eff6ff",
    },
  });

  const typePickerGridStyle = css({
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "6px",
    marginTop: "8px",
    padding: "12px",
    backgroundColor: white,
    border: `1px solid ${theme.colors.borderOpaque}`,
    borderRadius: "8px",
  });

  const typePickerBtnStyle = (type: FieldType) => {
    const config = FIELD_TYPE_COLORS[type];
    return css({
      display: "flex",
      alignItems: "center",
      gap: "8px",
      padding: "8px 10px",
      border: `1px solid ${theme.colors.borderOpaque}`,
      borderRadius: "6px",
      cursor: "pointer",
      backgroundColor: white,
      ":hover": { backgroundColor: config.bg, borderColor: config.color },
    });
  };

  const typeIconSmallStyle = (type: FieldType) => {
    const config = FIELD_TYPE_COLORS[type];
    return css({
      width: "22px",
      height: "22px",
      borderRadius: "4px",
      backgroundColor: config.bg,
      color: config.color,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "11px",
      fontWeight: "700",
      flexShrink: 0,
    });
  };

  const addFieldNameRowStyle = css({
    display: "flex",
    gap: "8px",
    marginTop: "8px",
    alignItems: "center",
  });

  const inputStyle = css({
    flex: "1",
    padding: "7px 10px",
    fontSize: "13px",
    fontFamily: "var(--font-inter), sans-serif",
    color: theme.colors.contentPrimary,
    backgroundColor: white,
    border: `1px solid ${theme.colors.borderOpaque}`,
    borderRadius: "6px",
    outline: "none",
    ":focus": { borderColor: theme.colors.buttonPrimaryFill },
  });

  const confirmAddBtnStyle = css({
    backgroundColor: theme.colors.buttonPrimaryFill,
    color: "#fff",
    border: "none",
    borderRadius: "6px",
    padding: "7px 14px",
    fontSize: "13px",
    fontWeight: "600",
    cursor: "pointer",
    whiteSpace: "nowrap",
    fontFamily: "var(--font-inter), sans-serif",
    ":hover": { backgroundColor: theme.colors.buttonPrimaryHover },
  });

  const handleAddField = () => {
    if (!pendingType || !newFieldName.trim()) return;
    const newField: ProductField = {
      id: uid(),
      name: newFieldName.trim(),
      type: pendingType,
      required: false,
      options: pendingType === "select" || pendingType === "multiselect" ? [] : undefined,
      columns: pendingType === "table" ? [] : undefined,
    };
    onUpdate({ ...phase, fields: [...phase.fields, newField] });
    setPendingType(null);
    setNewFieldName("");
    setShowTypePicker(false);
  };

  return (
    <div
      className={phaseRowStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={phaseHeaderStyle} onClick={() => setExpanded((v) => !v)}>
        <span className={dragHandleStyle}>⋮⋮</span>
        <span className={dotStyle} />
        <input
          className={phaseNameInputStyle}
          value={phase.name}
          onChange={(e) => onUpdate({ ...phase, name: e.target.value })}
          onClick={(e) => e.stopPropagation()}
          placeholder="Nombre de la fase"
        />
        <span className={phaseHintStyle}>{phase.fields.length} campos</span>
        <button
          className={chevronBtnStyle}
          onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}
        >
          ▼
        </button>
        <button
          className={deletePhaseBtnStyle}
          onClick={(e) => { e.stopPropagation(); onDelete(); }}
        >
          ×
        </button>
      </div>

      <div className={phaseBodyStyle}>
        {phase.fields.map((field) => (
          <FieldCard
            key={field.id}
            field={field}
            white={white}
            theme={theme}
            css={css}
            onUpdate={(updated) =>
              onUpdate({
                ...phase,
                fields: phase.fields.map((f) => (f.id === field.id ? updated : f)),
              })
            }
            onDelete={() =>
              onUpdate({
                ...phase,
                fields: phase.fields.filter((f) => f.id !== field.id),
              })
            }
          />
        ))}

        {!showTypePicker && !pendingType && (
          <button
            className={addFieldBtnStyle}
            onClick={() => setShowTypePicker(true)}
          >
            ＋ Agregar campo a la fase...
          </button>
        )}

        {showTypePicker && !pendingType && (
          <div>
            <button className={addFieldBtnStyle} onClick={() => setShowTypePicker(false)}>
              Cancelar
            </button>
            <div className={typePickerGridStyle}>
              {ALL_FIELD_TYPES.map((type) => {
                const config = FIELD_TYPE_COLORS[type];
                return (
                  <button
                    key={type}
                    className={typePickerBtnStyle(type)}
                    onClick={() => {
                      setPendingType(type);
                      setShowTypePicker(false);
                    }}
                  >
                    <span className={typeIconSmallStyle(type)}>{config.icon}</span>
                    <span style={{ fontSize: "12px", fontFamily: "var(--font-inter), sans-serif" }}>
                      {config.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {pendingType && (
          <div className={addFieldNameRowStyle}>
            <span className={css({
              width: "24px",
              height: "24px",
              borderRadius: "4px",
              backgroundColor: FIELD_TYPE_COLORS[pendingType].bg,
              color: FIELD_TYPE_COLORS[pendingType].color,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "12px",
              fontWeight: "700",
              flexShrink: 0,
            })}>
              {FIELD_TYPE_COLORS[pendingType].icon}
            </span>
            <input
              className={inputStyle}
              value={newFieldName}
              onChange={(e) => setNewFieldName(e.target.value)}
              placeholder="Nombre del campo"
              autoFocus
              onKeyDown={(e) => { if (e.key === "Enter") handleAddField(); if (e.key === "Escape") { setPendingType(null); setNewFieldName(""); } }}
            />
            <button className={confirmAddBtnStyle} onClick={handleAddField}>
              Agregar
            </button>
            <button
              className={css({
                background: "none",
                border: `1px solid ${theme.colors.borderOpaque}`,
                borderRadius: "6px",
                padding: "7px 10px",
                fontSize: "12px",
                cursor: "pointer",
                color: theme.colors.contentSecondary,
                fontFamily: "var(--font-inter), sans-serif",
              })}
              onClick={() => { setPendingType(null); setNewFieldName(""); }}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── ProductForm ───────────────────────────────────────────────────────────────

export const ProductForm = forwardRef<ProductFormHandle, ProductFormProps>(
  function ProductForm({ initialValues, onDirtyChange }, ref) {
    const [css, theme] = useStyletron();
    const white = (theme.colors as Record<string, string>).mono100 ?? "#ffffff";

    const [name, setName] = useState(initialValues?.name ?? "");
    const [description, setDescription] = useState(initialValues?.description ?? "");
    const [minPrice, setMinPrice] = useState<number>(initialValues?.min_price ?? 0);
    const [phases, setPhases] = useState<ProductPhase[]>(initialValues?.phases ?? []);
    const [errors, setErrors] = useState<{ name?: string }>({});
    const [newPhaseName, setNewPhaseName] = useState("");

    const markDirty = useCallback(() => {
      onDirtyChange?.(true);
    }, [onDirtyChange]);

    useImperativeHandle(ref, () => ({
      getValues: (): ProductFormValues => ({
        name,
        description,
        min_price: minPrice,
        phases,
        is_active: initialValues?.is_active ?? true,
      }),
      validate: async (): Promise<boolean> => {
        const newErrors: { name?: string } = {};
        if (!name.trim()) {
          newErrors.name = "El nombre del producto es obligatorio";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
      },
    }));

    const addPhase = () => {
      if (!newPhaseName.trim()) return;
      const phase: ProductPhase = {
        id: uid(),
        name: newPhaseName.trim(),
        fields: [],
      };
      setPhases((prev) => [...prev, phase]);
      setNewPhaseName("");
      markDirty();
    };

    const updatePhase = (id: string, updated: ProductPhase) => {
      setPhases((prev) => prev.map((p) => (p.id === id ? updated : p)));
      markDirty();
    };

    const deletePhase = (id: string) => {
      setPhases((prev) => prev.filter((p) => p.id !== id));
      markDirty();
    };

    // ── Styles ──

    const cardStyle = css({
      backgroundColor: white,
      border: `1px solid ${theme.colors.borderOpaque}`,
      borderRadius: "12px",
      padding: "24px",
      marginBottom: "16px",
    });

    const cardTitleStyle = css({
      fontSize: "15px",
      fontWeight: "700",
      color: theme.colors.contentPrimary,
      margin: "0 0 4px 0",
      fontFamily: "var(--font-inter), sans-serif",
    });

    const cardSubtitleStyle = css({
      fontSize: "13px",
      color: theme.colors.contentSecondary,
      margin: "0 0 20px 0",
      fontFamily: "var(--font-inter), sans-serif",
    });

    const twoColStyle = css({
      display: "grid",
      gridTemplateColumns: "2fr 180px",
      gap: "12px",
      marginBottom: "12px",
    });

    const labelStyle = css({
      fontSize: "12px",
      fontWeight: "600",
      color: theme.colors.contentSecondary,
      fontFamily: "var(--font-inter), sans-serif",
      marginBottom: "6px",
      display: "block",
      letterSpacing: "0.03em",
    });

    const inputStyle = css({
      width: "100%",
      padding: "9px 12px",
      fontSize: "14px",
      fontFamily: "var(--font-inter), sans-serif",
      color: theme.colors.contentPrimary,
      backgroundColor: theme.colors.backgroundSecondary,
      border: `1px solid ${theme.colors.borderOpaque}`,
      borderRadius: "8px",
      outline: "none",
      boxSizing: "border-box",
      ":focus": {
        borderColor: theme.colors.buttonPrimaryFill,
        backgroundColor: white,
      },
    });

    const inputErrorStyle = css({
      width: "100%",
      padding: "9px 12px",
      fontSize: "14px",
      fontFamily: "var(--font-inter), sans-serif",
      color: theme.colors.contentPrimary,
      backgroundColor: theme.colors.backgroundSecondary,
      border: `1px solid #ef4444`,
      borderRadius: "8px",
      outline: "none",
      boxSizing: "border-box",
      ":focus": {
        borderColor: "#ef4444",
        backgroundColor: white,
      },
    });

    const errorMsgStyle = css({
      fontSize: "12px",
      color: "#ef4444",
      marginTop: "4px",
      fontFamily: "var(--font-inter), sans-serif",
    });

    const textareaStyle = css({
      width: "100%",
      padding: "9px 12px",
      fontSize: "14px",
      fontFamily: "var(--font-inter), sans-serif",
      color: theme.colors.contentPrimary,
      backgroundColor: theme.colors.backgroundSecondary,
      border: `1px solid ${theme.colors.borderOpaque}`,
      borderRadius: "8px",
      outline: "none",
      boxSizing: "border-box",
      minHeight: "80px",
      resize: "vertical",
      ":focus": {
        borderColor: theme.colors.buttonPrimaryFill,
        backgroundColor: white,
      },
    });

    const addPhaseRowStyle = css({
      display: "flex",
      gap: "8px",
      marginTop: "12px",
      alignItems: "center",
    });

    const addPhaseBtnStyle = css({
      backgroundColor: theme.colors.buttonPrimaryFill,
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      padding: "9px 16px",
      fontSize: "13px",
      fontWeight: "600",
      cursor: "pointer",
      whiteSpace: "nowrap",
      fontFamily: "var(--font-inter), sans-serif",
      ":hover": { backgroundColor: theme.colors.buttonPrimaryHover },
    });

    const emptyStateStyle = css({
      textAlign: "center",
      padding: "32px 16px",
      color: theme.colors.contentSecondary,
      fontSize: "14px",
      fontFamily: "var(--font-inter), sans-serif",
    });

    return (
      <div>
        {/* Card 1 — Información básica */}
        <div className={cardStyle}>
          <h3 className={cardTitleStyle}>Información básica</h3>

          <div className={twoColStyle}>
            <div>
              <label className={labelStyle}>Nombre del producto *</label>
              <input
                className={errors.name ? inputErrorStyle : inputStyle}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  markDirty();
                  if (e.target.value.trim()) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Ej: Etiqueta plastificada"
              />
              {errors.name && <p className={errorMsgStyle}>{errors.name}</p>}
            </div>
            <div>
              <label className={labelStyle}>Precio mínimo (Bs)</label>
              <input
                className={inputStyle}
                type="number"
                min="0"
                value={minPrice === 0 ? "" : minPrice}
                onChange={(e) => {
                  setMinPrice(parseFloat(e.target.value) || 0);
                  markDirty();
                }}
                placeholder="0"
              />
            </div>
          </div>

          <div>
            <label className={labelStyle}>Descripción</label>
            <textarea
              className={textareaStyle}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                markDirty();
              }}
              placeholder="Descripción del producto (opcional)"
            />
          </div>
        </div>

        {/* Card 2 — Fases de producción */}
        <div className={cardStyle}>
          <h3 className={cardTitleStyle}>Fases de producción</h3>
          <p className={cardSubtitleStyle}>
            Define las etapas del proceso productivo y los campos de información que se capturan en cada una.
          </p>

          {phases.length === 0 && (
            <div className={emptyStateStyle}>
              Sin fases aún. Agrega la primera.
            </div>
          )}

          {phases.map((phase) => (
            <PhaseRow
              key={phase.id}
              phase={phase}
              white={white}
              theme={theme}
              css={css}
              onUpdate={(updated) => updatePhase(phase.id, updated)}
              onDelete={() => deletePhase(phase.id)}
            />
          ))}

          <div className={addPhaseRowStyle}>
            <input
              className={inputStyle}
              value={newPhaseName}
              onChange={(e) => setNewPhaseName(e.target.value)}
              placeholder="Nombre de la nueva fase"
              onKeyDown={(e) => { if (e.key === "Enter") addPhase(); }}
            />
            <button className={addPhaseBtnStyle} onClick={addPhase}>
              Agregar
            </button>
          </div>
        </div>
      </div>
    );
  }
);
