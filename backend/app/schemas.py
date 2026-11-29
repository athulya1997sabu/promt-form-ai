"""Pydantic models that define a valid form schema.

The LLM must return data matching FormSchema. Anything that fails
validation is sent back to the model for a retry.
"""
import re
from typing import Literal, Optional

from pydantic import BaseModel, Field, model_validator

FieldType = Literal["text", "textarea", "number", "email", "select", "date", "checkbox"]


class ShowIf(BaseModel):
    """Show a field only when another field has a given value.
    For checkbox fields use "true" / "false" as the value."""

    field: str
    equals: str


class FormField(BaseModel):
    name: str = Field(description="snake_case unique id, e.g. full_name")
    label: str
    type: FieldType
    required: bool = False
    placeholder: Optional[str] = None
    options: Optional[list[str]] = Field(
        default=None, description="Required for select fields"
    )
    show_if: Optional[ShowIf] = None


class FormSchema(BaseModel):
    title: str
    description: Optional[str] = None
    fields: list[FormField] = Field(min_length=1, max_length=30)

    @model_validator(mode="after")
    def check_consistency(self) -> "FormSchema":
        names = [f.name for f in self.fields]
        if len(names) != len(set(names)):
            raise ValueError("field names must be unique")

        for f in self.fields:
            if not re.fullmatch(r"[a-z][a-z0-9_]*", f.name):
                raise ValueError(f"field name '{f.name}' must be snake_case")
            if f.type == "select" and not f.options:
                raise ValueError(f"select field '{f.name}' needs options")
            if f.type != "select" and f.options:
                raise ValueError(f"only select fields can have options ('{f.name}')")
            if f.show_if:
                if f.show_if.field not in names:
                    raise ValueError(
                        f"show_if in '{f.name}' references unknown field '{f.show_if.field}'"
                    )
                if f.show_if.field == f.name:
                    raise ValueError(f"'{f.name}' cannot depend on itself")
        return self
