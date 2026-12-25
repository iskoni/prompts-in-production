#!/usr/bin/env python3
"""Validate a JSON output file against a JSON Schema, with no third-party dependencies.

Design rule: this tool never passes a document it did not fully check.

Every keyword in the schema is either implemented or raises
UnsupportedSchemaFeature. A validator that silently ignores a constraint is
worse than no validator, because it reports success on output that violates
the contract. If you extend a schema with a keyword this tool does not know,
it will refuse to run rather than under-validate.

Supported: $schema, $id, $comment, title, description, default, examples,
type, enum, const, required, properties, additionalProperties, items,
minimum, maximum, exclusiveMinimum, exclusiveMaximum, multipleOf,
minLength, maxLength, pattern, minItems, maxItems, uniqueItems, nullable.

Usage:
    validate_structured_output.py SCHEMA.json OUTPUT.json

Exit codes: 0 valid, 1 invalid, 2 not checked (unsupported schema, missing file,
nesting too deep to follow).
"""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from fractions import Fraction
from pathlib import Path
from typing import Any

# Keywords carrying no validation semantics for this tool.
ANNOTATIONS = {"$schema", "$id", "$comment", "title", "description",
               "default", "examples", "deprecated", "readOnly", "writeOnly"}

SUPPORTED = ANNOTATIONS | {
    "type", "enum", "const", "required", "properties", "additionalProperties",
    "items", "minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum",
    "multipleOf", "minLength", "maxLength", "pattern", "minItems", "maxItems",
    "uniqueItems", "nullable",
}

def _same(a: Any, b: Any) -> bool:
    """JSON equality: 1 equals 1.0, but true never equals 1.

    Python says ``True == 1``, so ``==`` alone would accept the wrong type.
    """
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(map(_same, a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(_same(a[k], b[k]) for k in a)
    return a == b


def _is_finite(value: int | float) -> bool:
    """``math.isfinite`` alone raises on an integer too large for a float."""
    return isinstance(value, int) or math.isfinite(value)


def _is_number(value: Any) -> bool:
    return (isinstance(value, (int, float)) and not isinstance(value, bool)
            and _is_finite(value))


TYPE_CHECKS = {
    "object": lambda v: isinstance(v, dict),
    "array": lambda v: isinstance(v, list),
    "string": lambda v: isinstance(v, str),
    "number": _is_number,
    "integer": lambda v: _is_number(v) and v == int(v),      # 1.0 is an integer
    "boolean": lambda v: isinstance(v, bool),
    "null": lambda v: v is None,
}


class ValidationError(Exception):
    """The document violates the schema."""


class UnsupportedSchemaFeature(Exception):
    """The schema uses a keyword this validator does not implement."""


def _assert_supported(schema: dict[str, Any], path: str) -> None:
    unknown = sorted(set(schema) - SUPPORTED)
    if unknown:
        raise UnsupportedSchemaFeature(
            f"{path}: schema uses unimplemented keyword(s) {unknown}. "
            f"Refusing to validate rather than skip them."
        )
    if not isinstance(schema.get("additionalProperties", True), bool):
        raise UnsupportedSchemaFeature(
            f"{path}: additionalProperties must be true or false here; "
            f"a schema for the extra fields is not implemented")


def check_schema(schema: Any, path: str = "$") -> None:
    """Refuse the whole schema before looking at the document.

    Otherwise an unknown keyword under a field that happens to be absent would
    go unnoticed, and the document would be reported as valid.
    """
    if not isinstance(schema, dict):
        raise UnsupportedSchemaFeature(f"{path}: schema must be an object")
    _assert_supported(schema, path)
    for key, child in schema.get("properties", {}).items():
        check_schema(child, f"{path}.{key}")
    if "items" in schema:
        check_schema(schema["items"], f"{path}[]")


def _python_pattern(pattern: str) -> str:
    """In JSON Schema ``$`` means the end. In Python it also matches before a
    final newline, so ``"INV-1\\n"`` would pass ``^INV-[0-9]$``."""
    out, in_class, i = [], False, 0
    while i < len(pattern):
        c = pattern[i]
        if c == "\\":
            out.append(pattern[i:i + 2])
            i += 2
            continue
        in_class = (c == "[" or in_class) and c != "]"
        out.append(r"\Z" if c == "$" and not in_class else c)
        i += 1
    return "".join(out)


def validate(value: Any, schema: dict[str, Any], path: str = "$") -> None:
    if not isinstance(schema, dict):
        raise UnsupportedSchemaFeature(f"{path}: schema must be an object")
    _assert_supported(schema, path)

    if schema.get("nullable") and value is None:
        return

    types = schema.get("type")
    if types is not None:
        for t in ([types] if isinstance(types, str) else types):
            if t not in TYPE_CHECKS:
                raise UnsupportedSchemaFeature(f"{path}: unknown type {t!r}")
        if not any(TYPE_CHECKS[t](value)
                   for t in ([types] if isinstance(types, str) else types)):
            raise ValidationError(
                f"{path}: expected {types}, got {type(value).__name__}")

    if "const" in schema and not _same(value, schema["const"]):
        raise ValidationError(f"{path}: must equal {schema['const']!r}, got {value!r}")

    if "enum" in schema and not any(_same(value, e) for e in schema["enum"]):
        raise ValidationError(f"{path}: must be one of {schema['enum']}, got {value!r}")

    if isinstance(value, str):
        _check_string(value, schema, path)
    if isinstance(value, (int, float)) and not isinstance(value, bool):
        _check_number(value, schema, path)
    if isinstance(value, dict):
        _check_object(value, schema, path)
    if isinstance(value, list):
        _check_array(value, schema, path)


def _check_string(value: str, schema: dict[str, Any], path: str) -> None:
    if "minLength" in schema and len(value) < schema["minLength"]:
        raise ValidationError(f"{path}: shorter than minLength {schema['minLength']}")
    if "maxLength" in schema and len(value) > schema["maxLength"]:
        raise ValidationError(f"{path}: longer than maxLength {schema['maxLength']}")
    if "pattern" in schema and not re.search(
            _python_pattern(schema["pattern"]), value, re.ASCII):
        raise ValidationError(
            f"{path}: {value!r} does not match pattern {schema['pattern']!r}")


def _check_number(value: float, schema: dict[str, Any], path: str) -> None:
    if "minimum" in schema and value < schema["minimum"]:
        raise ValidationError(f"{path}: {value} below minimum {schema['minimum']}")
    if "maximum" in schema and value > schema["maximum"]:
        raise ValidationError(f"{path}: {value} above maximum {schema['maximum']}")
    if "exclusiveMinimum" in schema and value <= schema["exclusiveMinimum"]:
        raise ValidationError(
            f"{path}: {value} not above exclusiveMinimum {schema['exclusiveMinimum']}")
    if "exclusiveMaximum" in schema and value >= schema["exclusiveMaximum"]:
        raise ValidationError(
            f"{path}: {value} not below exclusiveMaximum {schema['exclusiveMaximum']}")
    if "multipleOf" in schema and not _is_multiple_of(value, schema["multipleOf"]):
        raise ValidationError(f"{path}: {value} not a multiple of {schema['multipleOf']}")


def _is_multiple_of(value: float, divisor: Any) -> bool:
    """Exact multiple-of test for JSON numbers.

    ``value % divisor`` is the obvious implementation and it is wrong. Binary
    floats cannot represent most decimal fractions, so ``0.3 % 0.1`` evaluates
    to ``0.09999999999999998`` and a conforming price is rejected. JSON numbers
    are written as decimal literals, so compare them exactly:
    ``Fraction(str(x))`` recovers the literal the document carried, because the
    repr of a float is the shortest string that round-trips to it.
    """
    if not isinstance(divisor, (int, float)) or isinstance(divisor, bool) or divisor <= 0:
        raise UnsupportedSchemaFeature(
            f"multipleOf must be a number greater than zero, got {divisor!r}")
    if not _is_finite(value):
        raise ValidationError(f"{value} is not a finite number")
    return Fraction(str(value)) % Fraction(str(divisor)) == 0


def _check_object(value: dict[str, Any], schema: dict[str, Any], path: str) -> None:
    properties = schema.get("properties", {})
    for key in schema.get("required", []):
        if key not in value:
            raise ValidationError(f"{path}.{key}: required field missing")
    if schema.get("additionalProperties") is False:
        extra = sorted(set(value) - set(properties))
        if extra:
            raise ValidationError(f"{path}: unexpected field(s) {extra}")
    for key, child in properties.items():
        if key in value:
            validate(value[key], child, f"{path}.{key}")


def _check_array(value: list[Any], schema: dict[str, Any], path: str) -> None:
    if "minItems" in schema and len(value) < schema["minItems"]:
        raise ValidationError(f"{path}: fewer than minItems {schema['minItems']}")
    if "maxItems" in schema and len(value) > schema["maxItems"]:
        raise ValidationError(f"{path}: more than maxItems {schema['maxItems']}")
    if schema.get("uniqueItems"):
        if any(_same(a, b) for i, a in enumerate(value) for b in value[:i]):
            raise ValidationError(f"{path}: items are not unique")
    if "items" in schema:
        for index, item in enumerate(value):
            validate(item, schema["items"], f"{path}[{index}]")


def _refuse_constant(name: str) -> Any:
    raise ValueError(f"{name} is not JSON")


def _finite(text: str) -> float:
    value = float(text)
    if not math.isfinite(value):
        raise ValueError(f"{text} is too large to represent")
    return value


def _unique_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    found: dict[str, Any] = {}
    for key, value in pairs:
        if key in found:
            raise ValueError(f"duplicate key {key!r}")
        found[key] = value
    return found


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("schema", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    try:
        schema = json.loads(args.schema.read_text(encoding="utf-8"))
        text = args.output.read_text(encoding="utf-8")
    except (OSError, ValueError) as exc:
        print(f"cannot start: {exc}", file=sys.stderr)
        return 2
    try:
        document = json.loads(text, parse_constant=_refuse_constant,
                              parse_float=_finite, object_pairs_hook=_unique_keys)
    except ValueError as exc:
        print(f"invalid: not a JSON document: {exc}")
        return 1
    except RecursionError:
        print("not checked: the document is nested too deeply", file=sys.stderr)
        return 2

    try:
        check_schema(schema)
        validate(document, schema)
    except UnsupportedSchemaFeature as exc:
        print(f"schema error: {exc}", file=sys.stderr)
        return 2
    except RecursionError:
        print("not checked: nested too deeply", file=sys.stderr)
        return 2
    except ValidationError as exc:
        print(f"invalid: {exc}")
        return 1

    print("valid")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
