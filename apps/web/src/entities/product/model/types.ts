export type FieldType = "text" | "number" | "select" | "multiselect" | "user" | "table";

export interface TableColumn {
  id: string;
  name: string;
}

export interface ProductField {
  id: string;
  name: string;
  type: FieldType;
  required: boolean;
  options?: string[];
  columns?: TableColumn[];
}

export interface ProductPhase {
  id: string;
  name: string;
  fields: ProductField[];
}

export interface Product {
  id: string;
  account_id: string;
  name: string;
  description?: string;
  min_price?: number;
  phases: ProductPhase[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export const MOCK_ACCOUNT_ID = "mock-account-001";
