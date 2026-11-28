# Stage 3 — Mode rotation

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`spray_field` plus activation across sequential passes; mode-of-action recording, same-mode streaks, rotation resets, under-dose/tank-mix increments, resistance gate, completed-order truth.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | spray/activation tools registered once. | source-verified |
| Reachable | booking + activation gates. | source-verified |
| Executed | `withRecordedSprayMode` stores mode on effect. | source-verified |
| Effective | resistance gate from completed orders; product-id fallback. | source-verified — M-41-2 |
| Observable/recoverable | resistance status visible. | source-verified |
| Settled/durable | streak persists on work orders. | source-verified |
| Repeatable/economical | rotation resets streak; unlabelled products mis-group. | source-verified — M-41-2 |

## Complete trace
- **Tool/action and schema:** `spray_field`, `activate_work_order`.
- **Handler:** `registry-work-orders.ts#createSprayWorkOrder`.
- **Engine mutation:** `field-work-resistance.ts#withRecordedSprayMode:36` writes `modeOfAction`; `agronomy.ts#fieldMoaResistance`.
- **Scheduler/Night caller:** `crop-completion.ts:2662`.
- **Persisted state/invariants:** `PRODUCT_MODE` published modes.
- **Observation/alert:** resistance status.
- **Ledger/NAV:** product cost posted once.
- Exact symbols: src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder; src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode:36 / #sprayResistanceDecision:30; src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray.

## Positive path
Rotate from grass to broadleaf mode; assert streak reset.

## Negative / guard path
Spray two distinct unlabelled products; assert same-mode streak increments (currently fails: M-41-2).

## Findings raised in this stage
M-41-2 (Medium).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
