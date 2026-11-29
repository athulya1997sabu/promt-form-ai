import type { FormField, Values } from "./types";

/** A field is visible when it has no show_if, or its condition matches. */
export function isVisible(field: FormField, values: Values): boolean {
  if (!field.show_if) return true;
  const current = values[field.show_if.field];
  return String(current ?? "") === String(field.show_if.equals);
}

/** Returns a map of field name -> error message for visible required fields. */
export function validate(fields: FormField[], values: Values): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const f of fields) {
    if (!isVisible(f, values) || !f.required) continue;
    const v = values[f.name];
    const empty = f.type === "checkbox" ? v !== true : String(v ?? "").trim() === "";
    if (empty) errors[f.name] = `${f.label} is required`;
    else if (f.type === "email" && !/^\S+@\S+\.\S+$/.test(String(v)))
      errors[f.name] = "Enter a valid email";
  }
  return errors;
}
