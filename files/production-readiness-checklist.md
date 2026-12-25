# Production Readiness Checklist

Use this checklist before releasing an LLM workflow into production.

## Contract

- [ ] PROMPT-Contract exists.
- [ ] Owner is assigned.
- [ ] Risk level is defined.
- [ ] Output Contract is explicit.
- [ ] Failure Policy is defined.

## Context

- [ ] Context blocks are labelled.
- [ ] Trust levels are explicit.
- [ ] Retrieval policy is versioned.
- [ ] Context packer is versioned.
- [ ] Permission filtering occurs before context packing.

## Tools and Actions

- [ ] Tool definitions are typed.
- [ ] Tool side effects are classified.
- [ ] Runtime validates tool arguments.
- [ ] Permissions are enforced outside the model.
- [ ] Sensitive actions are approval-gated.
- [ ] Idempotency exists for write tools.

## Security

- [ ] Prompt injection tests exist.
- [ ] Tool-output injection tests exist.
- [ ] Secret redaction is implemented.
- [ ] Egress controls are defined.
- [ ] Code execution, if any, is sandboxed.
- [ ] Logs do not expose unnecessary sensitive data.

## Evaluation

- [ ] A golden dataset exists.
- [ ] Happy paths are covered.
- [ ] Edge cases are covered.
- [ ] Historical regressions are covered.
- [ ] Adversarial cases are covered.
- [ ] Release gates are defined.

## Operations

- [ ] Prompt version is recorded.
- [ ] Model/provider profile is recorded.
- [ ] Schema version is recorded.
- [ ] Deployment record exists.
- [ ] Rollback path is tested.
- [ ] Production monitoring is configured.
- [ ] Incident feedback process adds regression cases.

## Decision

- [ ] Ready for production.
- [ ] Ready for limited canary.
- [ ] Blocked pending fixes.

## Filled Release Decision Example

Workflow: `support_ticket_triage`

Contract:

- [x] PROMPT-Contract exists.
- [x] Owner is assigned.
- [x] Risk level is defined.
- [x] Output Contract is explicit.
- [x] Failure Policy is defined.

Security:

- [x] Prompt injection tests exist.
- [x] Tool-output injection tests exist.
- [x] Secret redaction is implemented.
- [x] Egress controls are defined.
- [x] Logs minimise sensitive context.

Evaluation:

- Golden dataset: `support_triage_golden_2026_06_15`
- Schema validity: 99.7% (illustrative; state the number of cases)
- Critical regressions: 0
- Unsupported claim rate: 0.3%
- Unauthorised tool executions: 0

Decision:

- [x] Ready for limited canary.

Canary limits:

- 5% of internal support traffic.
- No autonomous refund actions.
- Human review required for legal, safety, account takeover, and duplicate-charge cases above $100.
