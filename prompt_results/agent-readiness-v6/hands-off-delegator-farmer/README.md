# Hands-off delegator farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/88-hands-off-delegator-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on 2026-12-13.
No dispatcher probe was authorized; runtime behavior is **not re-probed**.
Claims are **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** The foreman tree, autonomy
  policy, delegation and Night auto-verification all execute. But
  delegated-review telemetry still never reaches rankability, and the
  withheld-pay loop can strand wages and crash a legitimate owner review.
- **Economic result: not established.** No fixed-seed season was run.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-foreman-setup.md](02-foreman-setup.md) | 2. Foreman setup |
| [03-autonomy-policy.md](03-autonomy-policy.md) | 3. Autonomy policy |
| [04-delegation.md](04-delegation.md) | 4. Delegation |
| [05-review.md](05-review.md) | 5. Review |
| [06-failure-modes.md](06-failure-modes.md) | 6. Failure modes |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **High HD-01** (prior D-01, still open) - delegated-task review outcomes do
  not feed `verificationRankabilityConsequence`: no production caller passes
  the telemetry (`season/attempt.ts:576`; `runner/results.ts:416`).
- **Critical HD-02** - withheld pay accumulates for the same failed task
  every Night it has fresh accrual, the owner-review release is capped at
  `task.hours x wage`, and `assertWithholdingReconciled` then throws on the
  leftover (`labor.ts:364-462`; `delegation.ts:367-410`).
- **Medium HD-03** - delegation review records share the 200-entry
  verification budget with field checks, so they can evict field evidence
  (`verification.ts:689, 786-788`).
- **Medium HD-04** - `delegateWorkOrder` never checks that the hand reports
  to the delegating manager; the org tree is advisory for delegation
  (`delegation.ts:686-737`).
- **Medium HD-05** - a zero review threshold plus `autoVerify` lets a foreman
  auto-approve every critical task without a performance floor
  (`delegation.ts:459-470`).
