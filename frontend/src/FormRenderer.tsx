import { useState } from "react";
import {
  Button,
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import type { FormField, FormSchema, Values } from "./types";
import { isVisible, validate } from "./rules";

function initialValues(fields: FormField[]): Values {
  const v: Values = {};
  for (const f of fields) v[f.name] = f.type === "checkbox" ? false : "";
  return v;
}

export function FormRenderer({ schema }: { schema: FormSchema }) {
  const [values, setValues] = useState<Values>(() => initialValues(schema.fields));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<Values | null>(null);

  const set = (name: string, value: string | boolean) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(schema.fields, values);
    setErrors(errs);
    if (Object.keys(errs).length === 0) {
      // only submit visible fields
      const out: Values = {};
      for (const f of schema.fields) if (isVisible(f, values)) out[f.name] = values[f.name];
      setSubmitted(out);
    } else setSubmitted(null);
  };

  const renderField = (f: FormField) => {
    const err = errors[f.name];
    const common = {
      label: f.label,
      required: !!f.required,
      error: !!err,
      helperText: err,
      fullWidth: true,
      placeholder: f.placeholder ?? undefined,
    };
    switch (f.type) {
      case "textarea":
        return (
          <TextField {...common} multiline minRows={3} value={values[f.name]}
            onChange={(e) => set(f.name, e.target.value)} />
        );
      case "select":
        return (
          <TextField {...common} select value={values[f.name]}
            onChange={(e) => set(f.name, e.target.value)}>
            {(f.options ?? []).map((o) => (
              <MenuItem key={o} value={o}>{o}</MenuItem>
            ))}
          </TextField>
        );
      case "checkbox":
        return (
          <FormControl error={!!err}>
            <FormControlLabel
              label={f.label + (f.required ? " *" : "")}
              control={
                <Checkbox checked={values[f.name] === true}
                  onChange={(e) => set(f.name, e.target.checked)} />
              }
            />
            {err && <FormHelperText>{err}</FormHelperText>}
          </FormControl>
        );
      case "date":
        return (
          <TextField {...common} type="date" slotProps={{ inputLabel: { shrink: true } }}
            value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />
        );
      default:
        return (
          <TextField {...common}
            type={f.type === "number" ? "number" : f.type === "email" ? "email" : "text"}
            value={values[f.name]} onChange={(e) => set(f.name, e.target.value)} />
        );
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <Stack spacing={2.5}>
        <div>
          <Typography variant="h5" fontWeight={700}>{schema.title}</Typography>
          {schema.description && (
            <Typography color="text.secondary">{schema.description}</Typography>
          )}
        </div>
        {schema.fields.filter((f) => isVisible(f, values)).map((f) => (
          <div key={f.name}>{renderField(f)}</div>
        ))}
        <Button type="submit" variant="contained" size="large">Submit</Button>
        {submitted && (
          <pre style={{ background: "#f4f4f8", padding: 12, borderRadius: 8, overflow: "auto" }}>
            {JSON.stringify(submitted, null, 2)}
          </pre>
        )}
      </Stack>
    </form>
  );
}
