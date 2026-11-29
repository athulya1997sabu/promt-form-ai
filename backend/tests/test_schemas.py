import pytest
from pydantic import ValidationError

from app.schemas import FormSchema


def make(fields):
    return {"title": "T", "fields": fields}


def test_valid_schema():
    s = FormSchema.model_validate(
        make(
            [
                {"name": "role", "label": "Role", "type": "select", "options": ["A", "Other"]},
                {
                    "name": "role_other",
                    "label": "Specify",
                    "type": "text",
                    "show_if": {"field": "role", "equals": "Other"},
                },
            ]
        )
    )
    assert len(s.fields) == 2


def test_select_needs_options():
    with pytest.raises(ValidationError):
        FormSchema.model_validate(make([{"name": "a", "label": "A", "type": "select"}]))


def test_duplicate_names():
    f = {"name": "a", "label": "A", "type": "text"}
    with pytest.raises(ValidationError):
        FormSchema.model_validate(make([f, f]))


def test_show_if_unknown_field():
    bad = {"name": "a", "label": "A", "type": "text", "show_if": {"field": "zzz", "equals": "x"}}
    with pytest.raises(ValidationError):
        FormSchema.model_validate(make([bad]))


def test_non_snake_case_name():
    with pytest.raises(ValidationError):
        FormSchema.model_validate(make([{"name": "Full Name", "label": "A", "type": "text"}]))
