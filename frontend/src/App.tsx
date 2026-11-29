import { useState } from "react";
import {
  Alert, Box, Button, Chip, CircularProgress, Container, Paper,
  Stack, Tab, Tabs, TextField, Typography,
} from "@mui/material";
import { generateForm } from "./api";
import { FormRenderer } from "./FormRenderer";
import type { FormSchema } from "./types";

const HISTORY_KEY = "promptform:history";
const EXAMPLES = [
  "Job application form with name, email and resume link",
  "Event registration with a meal choice; ask for dietary notes only if meal is Other",
  "Bug report with severity, steps to reproduce and browser",
];

function loadHistory(): string[] {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export default function App() {
  const [prompt, setPrompt] = useState("");
  const [schema, setSchema] = useState<FormSchema | null>(null);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState<number | null>(null);
  const [tab, setTab] = useState(0);
  const [history, setHistory] = useState<string[]>(loadHistory);

  const run = async (p: string) => {
    if (!p.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const { form, attempts } = await generateForm(p);
      setSchema(form);
      setJsonText(JSON.stringify(form, null, 2));
      setJsonError(null);
      setAttempts(attempts);
      const next = [p, ...history.filter((h) => h !== p)].slice(0, 8);
      setHistory(next);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const onJsonChange = (text: string) => {
    setJsonText(text);
    try {
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.fields)) throw new Error("Schema needs a 'fields' array");
      setSchema(parsed);
      setJsonError(null);
    } catch (e) {
      setJsonError(e instanceof Error ? e.message : "Invalid JSON");
    }
  };

  const exportJson = () => {
    const blob = new Blob([jsonText], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${(schema?.title ?? "form").toLowerCase().replace(/\s+/g, "-")}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Container maxWidth="md" sx={{ py: 5 }}>
      <Typography variant="h4" fontWeight={800}>PromptForm</Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Describe a form in plain English. Get a validated, editable, working form.
      </Typography>

      <Paper variant="outlined" sx={{ p: 2.5, mb: 3 }}>
        <Stack spacing={2}>
          <TextField
            multiline minRows={2} fullWidth value={prompt}
            label="Describe your form"
            placeholder="e.g. Event registration with meal choice..."
            onChange={(e) => setPrompt(e.target.value)}
          />
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {EXAMPLES.map((ex) => (
              <Chip key={ex} label={ex} size="small" onClick={() => setPrompt(ex)} />
            ))}
          </Stack>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Button variant="contained" disabled={loading || !prompt.trim()} onClick={() => run(prompt)}>
              Generate
            </Button>
            {schema && (
              <Button disabled={loading} onClick={() => run(prompt)}>Regenerate</Button>
            )}
            {loading && <CircularProgress size={22} />}
          </Stack>
          {error && <Alert severity="error">{error}</Alert>}
          {history.length > 0 && (
            <Box>
              <Typography variant="caption" color="text.secondary">Recent prompts</Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
                {history.map((h) => (
                  <Chip key={h} label={h.length > 40 ? h.slice(0, 40) + "…" : h}
                    size="small" variant="outlined" onClick={() => setPrompt(h)} />
                ))}
              </Stack>
            </Box>
          )}
        </Stack>
      </Paper>

      {schema && (
        <Paper variant="outlined" sx={{ p: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="Live preview" />
              <Tab label="Edit schema (JSON)" />
            </Tabs>
            <Stack direction="row" spacing={1} alignItems="center">
              {attempts !== null && (
                <Chip size="small" color={attempts === 1 ? "success" : "warning"}
                  label={attempts === 1 ? "valid on 1st try" : `valid after ${attempts} attempts`} />
              )}
              <Button size="small" onClick={exportJson}>Export JSON</Button>
            </Stack>
          </Stack>
          <Box sx={{ mt: 2 }}>
            {tab === 0 ? (
              <FormRenderer key={jsonText} schema={schema} />
            ) : (
              <>
                <TextField
                  multiline fullWidth minRows={14} value={jsonText}
                  onChange={(e) => onJsonChange(e.target.value)}
                  slotProps={{ input: { sx: { fontFamily: "monospace", fontSize: 13 } } }}
                />
                {jsonError && <Alert severity="warning" sx={{ mt: 1 }}>{jsonError}</Alert>}
              </>
            )}
          </Box>
        </Paper>
      )}
    </Container>
  );
}
