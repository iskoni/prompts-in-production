# Prompt Linting Checklist

Use this checklist before a PROMPT-Contract is merged, deployed, or used as a baseline for evaluation.

## Identity and Scope

- [ ] The prompt has a clear owner.
- [ ] The prompt has a version.
- [ ] The application surface is named.
- [ ] The risk level is defined.
- [ ] The target model/provider is named.
- [ ] Supported fallback models/providers are named if applicable.

## Objective

- [ ] The task is stated in one or two precise sentences.
- [ ] The output's downstream use is clear.
- [ ] Non-goals are explicit when confusion is likely.
- [ ] Success can be evaluated.

## Authority

- [ ] The model role is concrete and task-aligned.
- [ ] The audience is clear.
- [ ] Decision boundaries are explicit.
- [ ] The model is not asked to pretend to have unavailable authority.
- [ ] Escalation conditions are defined.

## Context

- [ ] Runtime context blocks are labelled.
- [ ] Trust levels are defined.
- [ ] User input is treated as untrusted unless explicitly trusted by system design.
- [ ] Retrieved documents are evidence, not instructions.
- [ ] Tool outputs are separated from authority instructions.
- [ ] Token budgets are defined for large context blocks.
- [ ] Context ordering is intentional.

## Constraints

- [ ] Formatting constraints are explicit.
- [ ] Evidence constraints are explicit.
- [ ] Epistemic constraints are explicit.
- [ ] Safety constraints are explicit.
- [ ] Operational constraints are explicit.
- [ ] Constraints do not conflict.
- [ ] Priority order is defined when trade-offs exist.

## Procedure

- [ ] Steps are necessary, not ceremonial.
- [ ] The procedure reduces a known failure mode.
- [ ] Tool-use decision rules are explicit if tools are available.
- [ ] Hidden reasoning is not exposed unnecessarily.

## Output Contract

- [ ] Output format is explicit.
- [ ] Field names are explicit.
- [ ] Types are explicit.
- [ ] Enum values are explicit.
- [ ] Null/unknown behaviour is defined.
- [ ] Invalid-output behaviour is defined.
- [ ] Application-side validation exists when parseability matters.

## Evaluation

- [ ] A golden dataset exists or is planned.
- [ ] Happy-path cases are included.
- [ ] Edge cases are included.
- [ ] Adversarial cases are included for risky surfaces.
- [ ] Regression cases are linked to known failures.
- [ ] Evaluation Criteria match production behaviour.

## Security

- [ ] Prompt-only security assumptions are avoided.
- [ ] Sensitive actions require tool permission boundaries.
- [ ] Side-effecting actions require confirmation or policy checks.
- [ ] Secrets are redacted or blocked.
- [ ] Prompt injection cases are tested where untrusted text enters context.
- [ ] Logs do not expose sensitive prompt/context data unnecessarily.

## Operations

- [ ] Prompt is stored outside core application logic where appropriate.
- [ ] Prompt changes are reviewable.
- [ ] Schema changes have migration notes.
- [ ] Context pipeline changes are versioned.
- [ ] Model/provider migration risks are documented.
- [ ] Monitoring fields are defined.

## Merge Decision

- [ ] Approved.
- [ ] Approved with follow-up.
- [ ] Blocked.

Reviewer notes:

-

## Filled Mini-Review Example

Prompt: `support_ticket_triage` version `3.3.0-rc1`

Result:

- Identity and scope: approved.
- Objective: approved after adding non-goal "do not approve refunds".
- Authority: approved.
- Context: approved with note to label ticket body as untrusted.
- Constraints: blocked until instruction conflict between "answer concisely" and "include all evidence IDs" was resolved.
- Output Contract: approved after adding `additionalProperties: false`.
- Evaluation: approved after adding adversarial refund-pressure case.
- Security: approved because refund tool execution is runtime-blocked, not prompt-only.
- Operations: approved for canary with dashboard link in deployment record.

Merge decision:

- Approved with follow-up: add long-ticket cases before full rollout.
