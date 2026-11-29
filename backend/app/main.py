from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .llm import generate_form
from .schemas import FormSchema

app = FastAPI(title="PromptForm API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class GenerateRequest(BaseModel):
    prompt: str = Field(min_length=3, max_length=1000)


class GenerateResponse(BaseModel):
    form: FormSchema
    attempts: int


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/generate", response_model=GenerateResponse)
def generate(req: GenerateRequest):
    try:
        form, attempts = generate_form(req.prompt)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:  # network / auth / rate limit
        raise HTTPException(status_code=502, detail=f"LLM request failed: {e}")
    return GenerateResponse(form=form, attempts=attempts)
