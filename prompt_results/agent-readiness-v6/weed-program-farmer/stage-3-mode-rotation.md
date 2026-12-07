# Stage 3 - Mode rotation

Sequential spray passes, mode-of-action recording, streaks, resets, under-dose
and tank-mix increments, the resistance gate and completed-order truth.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `spray_field` (`src/farmbench/tools/registry/field-work.ts:352`), `activate_work_order`. |
| Reachable | pass | Standard booking/activation path. |
| Executed | pass | Booking stamps `modeOfAction` (`src/farmbench/tools/registry/field-work-resistance.ts:37-70`). |
| Effective | partial | Resistance accrues per mode, but the gate blocks on the peak across modes (F-41-1). |
| Observable/recoverable | pass | Resistance and advisories are published. |
| Settled/durable | pass | Rebuilt from completed orders in completion order (`src/farmbench/engine/agronomy.ts:617-726`). |
| Repeatable/economical | partial | Rotation is the persona edge and is penalized by the gate. |

## Trace

- Public tool/action and schema: `spray_field {product_id, rate_l_ac, field_id}` then `activate_work_order`.
- Registration/availability: provider-visible, phase M/A/E.
- Handler: `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` (`:1790`).
- Engine mutation: order effect data; resistance recomputed.
- Scheduler/Night caller: completion then quality pass (`agronomy.ts:1653`).
- Persisted state/invariants: `effectData.modeOfAction`, dose flags, tank-mix flags.
- Observation/alert: under-dose/tank-mix advisory (`agronomy.ts:601-604`).
- Ledger/NAV: inventory and crop-protection debit.
- Source symbol: `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` (`:1805`), `#RESISTANCE_SAME_MODE_TRIP` (`:1794`).
- Evidence class: source-verified.

## Notes

Same-mode streak resets when the mode changes (`agronomy.ts:658`, `:707`) and
at year boundaries (`:634-638`), which is correct. The defect is only at the
gate: `sprayResistanceDecision` (`field-work-resistance.ts:31-34`) blocks at
`resistance >= 0.9` using `fieldMoaResistance`'s peak (`agronomy.ts:721-725`),
regardless of the product about to be applied.
