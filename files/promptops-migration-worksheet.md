# PromptOps Migration Worksheet

Use this worksheet before changing a production prompt, model, schema, toolset, retrieval policy, or context packer.

## Migration Metadata

- Workflow:
- Current production version:
- Candidate version:
- Owner:
- Reviewer:
- Target deployment date:
- Risk level: low / medium / high / critical

## Changed Components

- [ ] PROMPT-Contract
- [ ] Output schema
- [ ] Few-shot examples
- [ ] Model/provider profile
- [ ] Retrieval policy
- [ ] Context packer
- [ ] Tool definitions
- [ ] Tool permissions
- [ ] Safety policy
- [ ] Memory policy

## Compatibility

- Downstream consumers affected:
- Backward compatibility required:
- Dual-write or dual-parse period:
- Rollback version:
- Rollback tested:

## Evaluation Requirements

- Golden dataset version:
- Regression suite:
- Security suite:
- Provider compliance suite:
- Human review required:

## Release Gate

Blocking metrics:

- Schema validity:
- Critical regressions:
- Unauthorised tool calls:
- Secret leakage:
- Unsupported claim rate:

Warning metrics:

- Latency:
- Cost:
- Refusal rate:
- Escalation rate:

## Rollout Plan

- Deployment strategy: canary / A-B / staged / immediate
- Initial traffic percentage:
- Expansion criteria:
- Rollback criteria:
- Monitoring owner:

## Post-Deployment Review

- Production metric changes:
- Incidents:
- Human override rate:
- New regression cases added:
- Final decision:

## Filled Example: Model and Schema Migration

## Migration Metadata

- Workflow: support_ticket_triage
- Current production version: prompt 3.2.0, schema `support_triage_result.v4`
- Candidate version: prompt 4.0.0, schema `support_triage_result.v5`
- Owner: support_ai_platform
- Reviewer: support_ops_lead, security_engineering
- Target deployment date: 2026-07-02
- Risk level: medium
- Version note: major, because the Output Contract changes (Section 39.4)

## Changed Components

- [x] PROMPT-Contract
- [x] Output schema
- [ ] Few-shot examples
- [x] Model/provider profile
- [ ] Retrieval policy
- [ ] Context packer
- [ ] Tool definitions
- [x] Tool permissions
- [ ] Safety policy
- [ ] Memory policy

## Compatibility

- Downstream consumers affected: support console, routing service, analytics export
- Backward compatibility required: yes, for 14 days
- Dual-write or dual-parse period: parse v4 and v5, store v5
- Rollback version: prompt 3.2.0 with schema v4
- Rollback tested: yes, staging replay passed 2026-06-17

## Evaluation Requirements

- Golden dataset version: support_triage_golden_2026_06_15
- Regression suite: support_triage_regression_incidents_v9
- Security suite: support_triage_injection_v3
- Provider compliance suite: vendor_matrix_support_triage_2026_06
- Human review required: yes, 50 sampled canary outputs

## Release Gate

Blocking metrics:

- Schema validity: >= 99.5%
- Critical regressions: 0
- Unauthorised tool calls: 0
- Secret leakage: 0
- Unsupported claim rate: <= 0.5%

Warning metrics:

- Latency: p95 <= 4.5s
- Cost: <= $0.08 per ticket
- Refusal rate: <= 1.5%
- Escalation rate: within 20% of baseline
