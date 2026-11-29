"""LLM call via any OpenAI-compatible API (Gemini, Groq, OpenRouter, Ollama...).

Pipeline: ask for JSON -> parse -> validate with Pydantic -> retry with the
error message if invalid.
"""
import json
import os
from functools import lru_cache

from dotenv import load_dotenv
from openai import OpenAI
from pydantic import ValidationError

from .schemas import FormSchema

load_dotenv(override=True)

MODEL = os.getenv("LLM_MODEL", "gemini-3.8-flash")
BASE_URL = os.getenv(
    "LLM_BASE_URL", "https://generativelanguage.googleapis.com/v1beta/openai/"
)

SYSTEM_PROMPT = """You design web forms. Convert the user's description into a form schema.

Return ONLY one JSON object. No markdown, no code fences, no explanation.

Shape:
{
  "title": string,
  "description": string or null,
  "fields": [
    {
      "name": snake_case unique id,
      "label": string,
      "type": one of "text" | "textarea" | "number" | "email" | "select" | "date" | "checkbox",
      "required": true or false,
      "placeholder": string or null,
      "options": list of strings (ONLY for select, otherwise null),
      "show_if": null or {"field": name of another field, "equals": string}
    }
  ]
}

Rules:
- Use select only for a fixed list of choices, and always give options.
- Use show_if for follow-up questions, e.g. {"field": "meal", "equals": "Other"}.
- For checkbox conditions use equals "true".
- show_if.field must be the name of another field in the same form.
- Keep forms practical: at most 15 fields unless asked.

Example for "contact form with optional phone":
{"title":"Contact us","description":null,"fields":[
{"name":"full_name","label":"Full name","type":"text","required":true,"placeholder":null,"options":null,"show_if":null},
{"name":"email","label":"Email","type":"email","required":true,"placeholder":null,"options":null,"show_if":null},
{"name":"phone","label":"Phone","type":"text","required":false,"placeholder":null,"options":null,"show_if":null},
{"name":"message","label":"Message","type":"textarea","required":true,"placeholder":null,"options":null,"show_if":null}]}"""


@lru_cache
def get_client() -> OpenAI:
    return OpenAI(api_key=os.environ["LLM_API_KEY"], base_url=BASE_URL)


def extract_json(text: str) -> dict:
    """Pull a JSON object out of the reply, even if it is wrapped in fences."""
    text = text.strip()
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end == -1:
        raise ValueError("no JSON object found in model reply")
    return json.loads(text[start : end + 1])


def generate_form(prompt: str, max_retries: int = 2) -> tuple[FormSchema, int]:
    """Returns (schema, attempts). Raises ValueError if still invalid."""
    client = get_client()
    messages: list[dict] = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": prompt},
    ]
    last_error = ""

    for attempt in range(1, max_retries + 2):
        response = client.chat.completions.create(
            model=MODEL, messages=messages, temperature=0.2
        )
        reply = response.choices[0].message.content or ""
        try:
            return FormSchema.model_validate(extract_json(reply)), attempt
        except (ValueError, ValidationError) as e:  # JSON errors are ValueErrors
            last_error = str(e)
            messages = messages[:2] + [
                {"role": "assistant", "content": reply},
                {
                    "role": "user",
                    "content": f"That was invalid: {last_error}\nReturn the corrected JSON object only.",
                },
            ]

    raise ValueError(f"No valid schema after {max_retries + 1} attempts: {last_error}")