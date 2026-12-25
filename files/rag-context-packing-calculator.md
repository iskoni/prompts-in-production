# RAG Context-Packing Calculator

Use this worksheet to budget retrieved evidence before it enters the prompt.

## Inputs

- Model/context limit:
- Reserved output tokens:
- Reserved system/developer instruction tokens:
- Reserved user request tokens:
- Reserved tool definitions tokens:
- Safety buffer:

## Available Retrieval Budget

```text
available_retrieval_tokens =
context_limit
- reserved_output_tokens
- system_instruction_tokens
- user_request_tokens
- tool_definition_tokens
- safety_buffer
```

## Chunk Budget

| Source type | Max chunks | Max tokens/chunk | Priority | Trust level |
|---|---:|---:|---|---|
| Current policy docs | | | high | trusted/internal |
| Product docs | | | medium | internal |
| User-uploaded docs | | | medium | untrusted |
| Web content | | | low | untrusted |

## Packing Rules

- Prefer current authoritative sources over archived sources.
- Preserve source IDs and freshness metadata.
- Do not pack documents the user is not authorised to see.
- Label untrusted text as data, not instruction.
- Keep evidence near the task that uses it.
- Remove duplicated chunks unless repetition is useful evidence.

## Answerability Check

- [ ] Required source type present.
- [ ] Evidence is current enough.
- [ ] Evidence supports the target claim.
- [ ] Conflicting evidence is represented.
- [ ] Missing evidence triggers retrieval, tool use, or escalation.

## Trace Fields

- Retrieval query:
- Candidate count:
- Packed source IDs:
- Dropped source IDs and reasons:
- Token estimate:
- Context packer version:

## Worked Example: Support Policy Answer

Inputs:

- Model/context limit: 32,000
- Reserved output tokens: 1,200
- Reserved system/developer instruction tokens: 2,000
- Reserved user request tokens: 900
- Reserved tool definitions tokens: 1,100
- Safety buffer: 1,800

Calculation:

```text
available_retrieval_tokens =
32,000
- 1,200
- 2,000
- 900
- 1,100
- 1,800
= 25,000
```

Chunk budget:

| Source type | Max chunks | Max tokens/chunk | Priority | Trust level |
|---|---:|---:|---|---|
| Current refund policy | 5 | 900 | high | trusted/internal |
| Billing product docs | 4 | 700 | medium | internal |
| User ticket history | 3 | 600 | medium | untrusted |
| Archived policy | 1 | 500 | low | internal/stale |

These caps total 9,600 tokens against an available budget of 25,000. The gap is deliberate. Per-source caps bound the worst case - an unexpectedly large policy table, a verbose ticket thread, a customer attachment - while the remaining budget stays free for repair prompts and a second retrieval pass. A packer that fills its budget to the edge has nowhere to go when a chunk arrives larger than expected.

Packing decision:

- Packed: `refund_policy_2026_05`, `duplicate_charge_kb`, `invoice_status_tool_result`
- Dropped: `refund_policy_2024_11` because it was archived and contradicted current policy
- Token estimate: 4,850 retrieval tokens
- Context packer version: support_context_pack.2.1.0

Answerability check:

- Required source type present: yes
- Evidence current enough: yes
- Conflicting evidence represented: resolved by authority policy - the archived
  2024 policy was dropped as superseded, and the decision is recorded in the trace
  rather than left to the model
- Missing evidence action: none
