import { Product, MOCK_ACCOUNT_ID } from "./types";

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "prod-001",
    account_id: MOCK_ACCOUNT_ID,
    name: "Etiqueta plastificada",
    description: "Impresión offset, plastificado, troquelado",
    min_price: 200,
    is_active: true,
    created_at: "2026-06-01T10:00:00Z",
    updated_at: "2026-06-01T10:00:00Z",
    phases: [
      {
        id: "phase-001-1",
        name: "Diseño",
        fields: [
          { id: "f-001-1-1", name: "Responsable diseño", type: "user", required: true },
          { id: "f-001-1-2", name: "Arte", type: "select", required: true, options: ["Cliente", "Propio"] },
          { id: "f-001-1-3", name: "Observaciones", type: "text", required: false },
        ],
      },
      {
        id: "phase-001-2",
        name: "Impresión",
        fields: [
          { id: "f-001-2-1", name: "Máquina", type: "select", required: true, options: ["Offset A", "Offset B", "Digital"] },
          { id: "f-001-2-2", name: "Cantidad de pliegos", type: "number", required: true },
        ],
      },
      {
        id: "phase-001-3",
        name: "Plastificado",
        fields: [
          { id: "f-001-3-1", name: "Tipo", type: "select", required: true, options: ["Mate", "Brillo"] },
        ],
      },
      {
        id: "phase-001-4",
        name: "Troquelado",
        fields: [
          { id: "f-001-4-1", name: "Troquel", type: "text", required: true },
          {
            id: "f-001-4-2",
            name: "Materiales",
            type: "table",
            required: false,
            columns: [
              { id: "c1", name: "Material" },
              { id: "c2", name: "Cantidad" },
              { id: "c3", name: "Unidad" },
            ],
          },
        ],
      },
      {
        id: "phase-001-5",
        name: "Control de calidad",
        fields: [
          { id: "f-001-5-1", name: "Inspector", type: "user", required: true },
          { id: "f-001-5-2", name: "Resultado", type: "select", required: true, options: ["Aprobado", "Rechazado", "Correcciones menores"] },
        ],
      },
    ],
  },
  {
    id: "prod-002",
    account_id: MOCK_ACCOUNT_ID,
    name: "Tarjeta de presentación",
    description: "Full color, couché 350g",
    min_price: 80,
    is_active: true,
    created_at: "2026-06-02T10:00:00Z",
    updated_at: "2026-06-02T10:00:00Z",
    phases: [
      {
        id: "phase-002-1",
        name: "Diseño",
        fields: [
          { id: "f-002-1-1", name: "Arte", type: "select", required: true, options: ["Cliente", "Propio"] },
          { id: "f-002-1-2", name: "Colores", type: "multiselect", required: false, options: ["CMYK", "Pantone", "Negro"] },
        ],
      },
      {
        id: "phase-002-2",
        name: "Impresión",
        fields: [
          { id: "f-002-2-1", name: "Máquina", type: "select", required: true, options: ["Digital", "Offset A"] },
          { id: "f-002-2-2", name: "Cantidad real", type: "number", required: true },
        ],
      },
      {
        id: "phase-002-3",
        name: "Acabados",
        fields: [
          { id: "f-002-3-1", name: "Acabado", type: "select", required: false, options: ["Sin acabado", "Barniz UV", "Plastificado mate", "Plastificado brillo"] },
        ],
      },
    ],
  },
  {
    id: "prod-003",
    account_id: MOCK_ACCOUNT_ID,
    name: "Volante",
    description: "Impresión a una o dos caras",
    min_price: 50,
    is_active: true,
    created_at: "2026-06-03T10:00:00Z",
    updated_at: "2026-06-03T10:00:00Z",
    phases: [
      {
        id: "phase-003-1",
        name: "Diseño",
        fields: [
          { id: "f-003-1-1", name: "Arte", type: "select", required: true, options: ["Cliente", "Propio"] },
        ],
      },
      {
        id: "phase-003-2",
        name: "Impresión",
        fields: [
          { id: "f-003-2-1", name: "Caras", type: "select", required: true, options: ["Una cara", "Dos caras"] },
          { id: "f-003-2-2", name: "Cantidad", type: "number", required: true },
        ],
      },
    ],
  },
];
