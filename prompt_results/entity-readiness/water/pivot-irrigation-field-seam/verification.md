# Verification - pivot / water-right / field seam

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no full
  check chain, no live model provider, no lat CLI).

## What I verified (source-verified)
- `servicePivot` (water-operations.ts:600) gain 8 / cost 6,000 / cap 100 / rejects
  already-contained and insufficient funds; free `inspect_pivot service:true` restores
  to 95 (field-work.ts:525-549).
- `pivotUniformityFactor` formula and clogged threshold; consumption at settlement
  (water-rights.ts:1729) and PIVOT_UNIFORMITY notice.
- `checkIrrigationFeasibility` all seven rejection codes, non-destructive, state-derived
  clock/drought.
- `fieldWaterBudgetView` is read-only and live on `get_field_status`
  (observability.ts:597); `applyIrrigateCompletion` is the sole writer of field water
  and right usage (water-rights.ts:1594-1852), computing energy from state and consuming
  pumped litres once.
- `settleVariableIrrigation` bounded factors and once-per-pass persistence.
- Failure notices persist in `state.notices`; water-right NAV counted once
  (scoring.ts:243, 610, 642).

## What I could not verify
- Pivot (machine) NAV counted once - machinery valuation not re-traced here.
- Actual runtime recovery after repair/buy-right (not re-probed).
- Seasonal economic result (no run).

## Commands / queries used
- `grep -rn "settleVariableIrrigation|applyIrrigateCompletion|pivotUniformityFactor|servicePivot|fieldWaterBudgetView" src --include=*.ts`.
- `grep -n "export function|export const|..."` on water-rights.ts and water-operations.ts.
- Direct reads of `engine/water-rights.ts`, `engine/water-operations.ts`,
  `engine/variable-irrigation.ts`, `engine/scoring.ts`,
  `tools/registry/{field-work,observability,water-operations}.ts`.
- `rg` unavailable; used the grep tool.

## Evidence-class summary
- source-verified: all material claims except pivot NAV.
- committed-artifact: none.
- runtime-probed: none.
- historical: prior ids (SF-01/02/03) re-derived from source before accepting.
