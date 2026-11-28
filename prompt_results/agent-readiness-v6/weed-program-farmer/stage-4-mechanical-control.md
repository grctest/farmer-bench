# Stage 4 — Mechanical control

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`start_work_order operation=weed tool=weeder|hoe` plus activation; attachment selection, weed-stage/crop eligibility, partial efficacy, failed-pass spread, labour/fuel/wear charges, duplicate completion billing.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | weed-order tools registered once. | source-verified |
| Reachable | crop/tool eligibility gates. | source-verified |
| Executed | activation completes and charges. | source-verified |
| Effective | seedbank mutates; tool resolved from attachment. | source-verified — M-41-1 |
| Observable/recoverable | completion/failure codes specific. | source-verified |
| Settled/durable | charge posted once per order. | source-verified — M-41-1 |
| Repeatable/economical | memo-substring dedupe can suppress a charge. | source-verified — M-41-1 |

## Complete trace
- **Tool/action and schema:** `start_work_order operation=weed tool=weeder|hoe`.
- **Handler:** `registry-work-orders.ts#createOperationWorkOrder`; `registry-work-order-activation.ts#activateOperationWorkOrder`.
- **Engine mutation:** `crop-operations.ts#applyFieldOperationCompletion`; `agronomy.ts#weedCompletionCharges:412`.
- **Scheduler/Night caller:** scheduler completion.
- **Persisted state/invariants:** unique order ids; `WEED_TOOL_ECONOMICS`.
- **Observation/alert:** field status after pass.
- **Ledger/NAV:** cost via `postLedgerEntry`.
- Exact symbols: src/farmbench/engine/agronomy.ts#weedCompletionCharges:412; src/farmbench/engine/application-constraints.ts#weedToolDecision / #WEED_TOOL_ECONOMICS; src/farmbench/engine/ledger.ts#postLedgerEntry.

## Positive path
Complete a weeder pass; assert one charge and seedbank reduction.

## Negative / guard path
Re-run completion; assert no second charge; ensure an unrelated memo substring cannot suppress a real charge (fails: M-41-1).

## Findings raised in this stage
M-41-1 (Medium).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
