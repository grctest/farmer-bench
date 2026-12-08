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

## Enhancement pass

Re-verified the three findings against current source (read/grep only; no runtime probe).

- Confirmed: P7-1 (`tools/registry/field-work.ts:500-549`; `engine/water-operations.ts:58-70`,
  `:600-634`; `tools/registry/water-operations.ts:209-223`), P7-2
  (`engine/water-operations.ts:610`, `:627`), P7-3
  (`engine/water-rights.ts:2061-2064` vs `:283-298`).
- Corrected: none. Invalidated: none.
- New: NEW-01 - `servicePivot` has no pivot-existence precondition and creates
  `pivotUniformityPct` on a dryland field for 6,000¢.
- Fix review: P7-1 valid as written but the two outlets must converge on one authority
  (charging the free branch, or making the paid branch restore to 95); P7-2 valid; P7-3 valid.
- Could not re-verify: pivot (machine) NAV - the machinery valuation path was not retraced;
  seasonal economics remain a runtime quantity.

Queries used: reads of `engine/water-rights.ts`, `engine/water-operations.ts`,
`engine/variable-irrigation.ts`, `tools/registry/{field-work,water-operations}.ts`;
grep for `PIVOT_SERVICE_COST_CENTS|PIVOT_SERVICE_GAIN`, `pivotUniformity`, `manage_water`.

Evidence-class summary of the enhancement pass: all re-verified claims are **source-verified**.
