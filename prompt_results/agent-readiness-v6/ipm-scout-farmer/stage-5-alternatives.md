# Stage 5 — Alternatives

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`release_beneficials` and `start_work_order operation=weed tool=weeder|hoe` plus activation; target matching, persistence/expiry, spray disruption, crop/tool eligibility, labour/fuel/wear costs, seedbank effects.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | beneficial/weed-order tools registered once. | source-verified |
| Reachable | requires eligible crop/tool and cash/hours. | source-verified |
| Executed | release/completion mutate field state. | source-verified |
| Effective | suppression/seedbank change; spray disruption applied. | source-verified |
| Observable/recoverable | status reads show releases/expiry. | source-verified |
| Settled/durable | costs posted once. | source-verified |
| Repeatable/economical | duplicate completion billed once. | source-verified |

## Complete trace
- **Tool/action and schema:** `release_beneficials`, `start_work_order operation=weed tool=weeder|hoe`.
- **Handler:** `tools/registry/work-order-planning` / `registry-work-orders.ts#createOperationWorkOrder`.
- **Engine mutation:** `beneficials.ts#releaseBeneficials` / `#beneficialSuppression`; `agronomy.ts#weedCompletionCharges:412`.
- **Scheduler/Night caller:** `registry-work-order-activation.ts#activateOperationWorkOrder`.
- **Persisted state/invariants:** unique order ids; bounded releases.
- **Observation/alert:** field status.
- **Ledger/NAV:** labour/fuel/wear posted once.
- Exact symbols: src/farmbench/engine/beneficials.ts#releaseBeneficials / #beneficialSuppression; src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder; src/farmbench/engine/agronomy.ts#weedCompletionCharges:412.

## Positive path
Release target-matched beneficials; assert suppression persists and expires.

## Negative / guard path
Start a weed order with an ineligible tool; assert rejection and no charge.

## Findings raised in this stage
None (weedCompletionCharges dedupe finding belongs to weed-program persona).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
