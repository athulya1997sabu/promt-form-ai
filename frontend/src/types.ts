export type FieldType =
  | "text"
  | "textarea"
  | "number"
  | "email"
  | "select"
  | "date"
  | "checkbox";

export interface ShowIf {
  field: string;
  equals: string;
}

export interface FormField {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string | null;
  options?: string[] | null;
  show_if?: ShowIf | null;
}

export interface FormSchema {
  title: string;
  description?: string | null;
  fields: FormField[];
}

export type Values = Record<string, string | boolean>;
