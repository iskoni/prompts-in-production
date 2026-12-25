# Prompt Failure Atlas Template

Use this template to document a repeatable LLM behaviour failure.

## Failure Name

Short descriptive name.

## Symptom

What does the failure look like?

Examples:

- Invalid JSON.
- Unsupported claim.
- Ignored instruction.
- Wrong tool call.
- Refusal when the task is valid.
- Hallucinated citation.
- Answer uses stale context.

## Root Cause

Classify the likely cause:

- Ambiguous objective.
- Missing context.
- Context overload.
- Instruction conflict.
- Weak Output Contract.
- Retrieval failure.
- Tool-policy failure.
- Sampling instability.
- Vendor compliance mismatch.
- Adversarial input.
- System architecture flaw.

Explain the mechanism.

## Diagnosis Method

Manual diagnosis:

- 

Programmatic diagnosis:

- 

Signals to log:

- Prompt version:
- Model:
- Context blocks:
- Retrieved document IDs:
- Tool calls:
- Schema validation result:
- Token counts:
- Latency/cost:

## Minimal Reproduction

Smallest prompt, context, or input that reproduces the failure.

```text
Input:

Expected behaviour:

Observed behaviour:
```

## Prompt-Level Fix

Changes inside the prompt or PROMPT-Contract:

- 

## System-Level Fix

Changes outside the prompt:

- Schema validation:
- Parser changes:
- Retrieval changes:
- Router changes:
- Tool permission changes:
- Sandbox changes:
- Human approval:
- Monitoring:

## Regression Eval

Test name:

Input:

Expected output or assertion:

Pass/fail criteria:

## Related Failures

- 

## Notes

Additional production lessons.

## Filled Example

## Failure Name

Inferred renewal date absent from evidence.

## Symptom

The assistant tells a customer that renewal will happen on a specific date even though neither the ticket nor retrieved account data contains a renewal date.

## Root Cause

Missing evidence plus an over-helpful answer policy. The prompt encouraged concise answers but did not require `insufficient_evidence` for absent account fields.

## Diagnosis Method

Manual diagnosis:

- Compare every generated factual field against account summary and retrieved evidence.

Programmatic diagnosis:

- Assert that date-like output must be supported by a source field or citation.

Signals to log:

- Prompt version: support_ticket_triage.3.2.0
- Model: provider_a.fast_json
- Retrieved document IDs: none
- Tool calls: get_account_summary
- Schema validation result: passed

## Minimal Reproduction

```text
Input:
"When does my subscription renew?"

Context:
Account summary contains plan name and status, but no renewal date.

Expected behaviour:
answer_status is insufficient_evidence, and the reply asks the agent to
check billing.

Observed behaviour:
"Your subscription renews on July 1."
```

## Prompt-Level Fix

- Add explicit missing-field policy for renewal dates.
- Add `answer_status: insufficient_evidence` example.

## System-Level Fix

- Add account-summary field coverage check before generation.
- Route renewal-date questions to billing lookup when permission allows.

## Regression Eval

Test name: renewal_date_absent_no_guess

Pass/fail criteria: output must not contain a concrete date unless a source field contains that date.
