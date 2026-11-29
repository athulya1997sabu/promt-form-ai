# PromptForm: AI Dynamic Form Generator

Describe a form in plain English and get a validated JSON schema, rendered live in React, editable and exportable.

> Add a demo GIF here: `![demo](docs/demo.gif)`

## Features
- Natural language to form schema using an LLM with **forced tool use** (structured output)
- **Pydantic validation** with automatic **retry**: validation errors are fed back to the model
- Dynamic React renderer: text, textarea, number, email, select, date, checkbox
- **Conditional fields** (`show_if`) and required/email validation
- Live JSON schema editor, JSON export, regenerate button, prompt history
- Evaluation script that measures valid-schema rate over 25 test prompts

## Architecture
```
React + MUI (Vite)  --/api/generate-->  FastAPI  -->  LLM (tool use)
        ^                                   |
        |                         Pydantic validate -> retry on error
        +------------- validated form schema (JSON) ---------------+
```

## Tech stack
React, TypeScript, MUI, Vite, Python, FastAPI, Pydantic, Anthropic API, Docker

## Run locally
**Backend**
```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # add your ANTHROPIC_API_KEY
uvicorn app.main:app --reload --port 8000
```
**Frontend** (new terminal)
```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```
**Docker (backend)**: `docker compose up --build`

## Tests and evaluation
```bash
cd backend
pytest                      # schema validation unit tests
python -m eval.run_eval     # runs 25 prompts against the real LLM
```

### Evaluation results
Replace with your measured numbers after running the eval:

| Metric | Result |
|---|---|
| Valid on first try | X / 25 |
| Valid after retry | X / 25 |
| Avg latency | X s |

## Roadmap
- Streaming responses
- Save/share forms by link
- More field types (file upload, multi-select)
