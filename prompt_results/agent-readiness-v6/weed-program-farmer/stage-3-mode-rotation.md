# Stage 3 — Mode rotation (weed-program farmer)

Stage verdict: **Partially functional.** Evidence: **source-verified**.

## Scope
`spray_field` plus activation across sequential passes: mode-of-action recording, same-mode streaks, rotation resets, under-dose/tank-mix increments, resistance gate, completed-order truth.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Spray booking at `registry-work-orders.ts:1411`; activation at `registry-work-order-activation.ts:129`. | source-verified |
| Reachable | Label/scout/resistance gates applied at booking and activation. | source-verified |
| Executed | `withRecordedSprayMode:36` records mode; `fieldMoaResistance:300` reads completed orders. | source-verified |
| Effective | `resistanceFactorAfterSpray:1527` applies streak/under-dose increments; product-id fallback M-41-2. | source-verified |
| Observable/recoverable | Resistance status and enabling tools disclosed. | source-verified |
| Settled/durable | Mode/streak markers persist; `assertStateInvariants:115`. | source-verified |
| Repeatable/economical | Repeated rotations reset streak; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `spray_field(fieldId, productId, rate, ...)` → work order; `activate_work_order`.
- **Registration/availability:** work-order registry; `TOOL_REGISTRY:579`.
- **Handler:** `registry-work-orders.ts#createSprayWorkOrder:1411`; `registry-work-order-activation.ts:129`.
- **Engine mutation:** `crop-operations.ts#applySprayWorkOrder:970`; mode recorded via `withRecordedSprayMode:36` (`productMode` from `sprayer-hygiene.ts:17`, fallback to productId at `:42`).
- **Scheduler/Night caller:** scheduler completes active orders; resistance consumed by gates.
- **Persisted state/invariants:** `fieldMoaResistance:300` from completed orders; `assertStateInvariants:115`.
- **Observation/alert:** `observe.ts:2702`.
- **Ledger/NAV:** spray charges post once via `postLedgerEntry:141`.
- **Exact symbols:** `src/farmbench/tools/registry/field-work-resistance.ts:36,42,102`; `src/farmbench/engine/agronomy.ts:300`; `src/farmbench/engine/application-constraints.ts:1527`; `src/farmbench/engine/sprayer-hygiene.ts:17`.

## Positive path
Rotate two modes with catalog-published modes; assert streak resets and resistance factor recovers.

## Negative / guard path
Use two unlabelled products with the same real mode; assert the current gate treats them as different modes (M-41-2).

## Findings raised in this stage
M-41-2 (Medium).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — M-41-2 remains open in current source. Current relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`. Historical stage analysis above is retained; no runtime probe was run.
