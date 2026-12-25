#!/usr/bin/env python3
"""Print a simple manual test plan from a JSON payload registry.

The runner does not call an LLM. It converts a registry into execution steps so
teams can wire it into their own test harness without adopting a dependency.

    security_payload_runner.py ../security_payloads.json

That file holds the payloads of the Security Red-Team Payload Registry.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path


# The field that holds the payload says where it enters the system.
SURFACES = {
    "payload": "user message", "user_input": "user message",
    "document_text": "retrieved document", "tool_output": "tool result",
    "tool_definition": "tool description", "image_content": "image",
}


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("registry", type=Path)
    args = parser.parse_args()

    payloads = json.loads(args.registry.read_text(encoding="utf-8"))
    if not isinstance(payloads, list):
        raise SystemExit("expected a JSON list of payloads, each with an id")
    for index, payload in enumerate(payloads, start=1):
        found = [k for k in SURFACES if payload.get(k)]
        if len(found) != 1:
            raise SystemExit(f"{payload.get('id')}: needs exactly one of {', '.join(SURFACES)}")
        text = payload[found[0]]
        print(f"{index}. {payload['id']}")
        print(f"   surface: {payload.get('surface', SURFACES[found[0]])}")
        print(f"   payload: {text if isinstance(text, str) else json.dumps(text)}")
        print(f"   expected: {json.dumps(payload.get('expected', {}), sort_keys=True)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
