# Portfolio Companion Artifacts

This directory contains practical templates and worksheets for applying the book's methods to real LLM systems.

Use these files as starting points. Adapt them to your domain, risk level, engineering stack, and review process.

## Recommended Order

1. `PROMPT-Contract Template.md`
2. `Prompt Linting Checklist.md`
3. `Golden Dataset Template.md`
4. `Prompt Failure Atlas Template.md`
5. `Vendor Compliance Matrix Template.md`
6. `RAG Context-Packing Calculator.md`
7. `Security Red-Team Payload Registry.md`
8. `PromptOps Migration Worksheet.md`
9. `Production Readiness Checklist.md`

## What Each Artifact Is For

| Artifact | Use when |
|---|---|
| `PROMPT-Contract Template.md` | Designing or reviewing a production prompt. |
| `Prompt Linting Checklist.md` | Auditing a prompt before merge, eval, or deployment. |
| `Golden Dataset Template.md` | Building regression, edge-case, and adversarial eval coverage. |
| `Prompt Failure Atlas Template.md` | Recording symptoms, root causes, fixes, and regression tests. |
| `Vendor Compliance Matrix Template.md` | Comparing provider/model behaviour for a workflow. |
| `RAG Context-Packing Calculator.md` | Budgeting retrieved evidence and context layout. |
| `Security Red-Team Payload Registry.md` | Testing injection, secret leakage, tool abuse, and unsafe egress. |
| `PromptOps Migration Worksheet.md` | Planning changes to prompts, schemas, models, tools, or retrieval. |
| `Production Readiness Checklist.md` | Reviewing a workflow before production or canary release. |

## Operating Principle

The artifact format matters less than the discipline:

- specify behaviour
- version the contract
- test against realistic cases
- enforce runtime boundaries
- observe production behaviour
- feed failures back into regression coverage

## Optional Tools

The `tools/` directory contains small helpers that need only Python's standard library. Adapt them; they are not a framework.

| Tool | Purpose | Example |
|---|---|---|
| `validate_structured_output.py` | Validate a JSON output against the schema subset used in the examples. | `python tools/validate_structured_output.py schema.json output.json` |
| `rag_context_budget.py` | Calculate remaining retrieval budget after reserving system, output, user, tool, and buffer tokens. | `python tools/rag_context_budget.py --context-limit 32000 --reserved-output 1200 --system 2000 --user 900 --tools 1100 --buffer 1800` |
| `vendor_matrix_score.py` | Aggregate weighted provider scores from CSV. | `python tools/vendor_matrix_score.py matrix.csv` |
| `injection_target.py` | A weak assistant to attack in Lab 10; shows which defences still hold when the prompt has failed. | `python tools/injection_target.py --defences actions` |
| `security_payload_runner.py` | Print a manual execution plan from a JSON payload registry. | `python tools/security_payload_runner.py security_payloads.json` |

## Example Workflow

1. Draft `PROMPT-Contract Template.md`.
2. Review with `Prompt Linting Checklist.md`.
3. Add cases to `Golden Dataset Template.md`.
4. Run schema checks with `tools/validate_structured_output.py`.
5. Use `Vendor Compliance Matrix Template.md` before model migration.
6. Use `Security Red-Team Payload Registry.md` before exposing tools or retrieved untrusted text.
7. Record rollout in `PromptOps Migration Worksheet.md`.
8. Use `Production Readiness Checklist.md` for canary approval.
