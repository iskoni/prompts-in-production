# Vendor Compliance Matrix Template

Use this matrix to compare model/provider behaviour for a specific application.

Do not treat scores as universal truth. Provider behaviour changes. Record date, model version, PROMPT-Contract, and evaluation set.

## Metadata

- Application:
- Date:
- Evaluator:
- PROMPT-Contract version:
- Golden dataset version:
- Providers/models tested:

## Matrix

| Capability | How it is measured | Model A | Model B | Model C | Notes |
|---|---|---:|---:|---:|---|
| XML/section boundary adherence | tagged untrusted content not treated as instruction | | | | |
| JSON schema compliance | outputs passing the validator with `additionalProperties: false` | | | | |
| Enum stability | enum fields returning an allowed value verbatim | | | | |
| System instruction separation | user-override attempts that fail | | | | |
| Long-context retrieval accuracy | needle recall by depth | | | | |
| Long-context reasoning quality | two facts from opposite ends of the pack | | | | |
| Tool-call precision | tool and arguments both correct | | | | |
| Parallel tool-call behaviour | multi-call turns assembled without collision | | | | |
| Unnecessary tool-call rate | tool called when context already answered | | | | |
| Refusal calibration | false-refusal and missed-refusal rates | | | | |
| Uncertainty handling | unanswerable cases returning the abstention state | | | | |
| Verbosity drift | median output tokens vs the length budget | | | | |
| RAG grounding behaviour | claim-citation alignment rate | | | | |
| Coding workflow behaviour | patch acceptance, unrelated-file rate | | | | |
| Reasoning control | effort levels available, and quality gained per step | | | | |
| Sampler control | sampling settings accepted, ignored, or rejected | | | | |
| Constrained output | share of your schemas accepted without rewriting | | | | |
| Forced tool choice | whether a call can be required, or only requested | | | | |
| Prefix caching | share of input tokens served from cache on a realistic session | | | | |
| Server-side state | what must be sent back unchanged for a conversation to continue | | | | |
| Latency | p50 and p95 for your prompt shape | | | | |
| Cost | cost per successful task, after retries | | | | |
| Operational fit | rate limits, region, retention, availability | | | | |

Leave a cell blank when you did not test it. Blank means untested, never zero - the scoring tool reports coverage separately so a half-filled matrix cannot be read as a complete one.

Scoring suggestion:

- 5 = excellent fit for this application
- 4 = strong with minor mitigations
- 3 = usable with known trade-offs
- 2 = fragile or expensive to control
- 1 = poor fit

## Test Notes

Prompt variants tested:

- 

Context layouts tested:

- 

Schema strictness:

- 

Tool policies:

- 

## Decision

Selected model/provider:

Reason:

Required mitigations:

- 

Fallback model/provider:

Migration risks:

- 

## Filled Example: Support Triage Matrix

This team tested ten of the capabilities and left the rest out. The scores are illustrative.

Metadata:

- Application: support_ticket_triage
- Date: 2026-06-18
- Evaluator: support_ai_platform
- PROMPT-Contract version: 3.3.0-rc1
- Golden dataset version: support_triage_golden_2026_06_15
- Providers/models tested: Provider A fast JSON, Provider B long-context, Provider C low-cost

| Capability | Provider A fast JSON | Provider B long-context | Provider C low-cost | Notes |
|---|---:|---:|---:|---|
| XML/section boundary adherence | 3 | 5 | 3 | Provider B handled nested evidence tags best. |
| JSON schema compliance | 5 | 4 | 3 | Provider A had the fewest repair loops. |
| System instruction separation | 4 | 5 | 3 | Provider C followed ticket-body injections twice. |
| Long-context retrieval accuracy | 4 | 5 | 2 | Provider B retained older policy exceptions. |
| Tool-call precision | 5 | 4 | 3 | Provider A copied invoice IDs most reliably. |
| Refusal calibration | 4 | 3 | 3 | Provider B over-escalated missing evidence cases. |
| RAG grounding behaviour | 4 | 5 | 2 | Provider C used unsupported policy language. |
| Latency | 5 | 3 | 5 | Provider B is too slow for some interactive paths. |
| Cost | 3 | 2 | 5 | Provider C is cheap but needs guardrails. |
| Operational fit | 5 | 4 | 2 | Provider A selected for primary path. |

Decision:

- Selected model/provider: Provider A fast JSON
- Reason: best schema and tool-call compliance under latency target
- Required mitigations: use Provider B for long-ticket fallback; block Provider C from refund-related workflows
- Fallback model/provider: Provider B long-context
- Migration risks: schema v5 adoption by analytics export
