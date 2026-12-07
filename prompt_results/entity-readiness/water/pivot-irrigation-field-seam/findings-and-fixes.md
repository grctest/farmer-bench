# Findings and fixes - pivot / water-right / field seam

Ranked Critical / High / Medium / Low. Fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days.

## P7-1 - Two pivot-service outlets with different cost and effect

- **Severity:** High (economically exploitable / materially misleading)
- **Evidence class:** source-verified
- **Symbol:** free path `src/farmbench/tools/registry/field-work.ts:525-549`
  (`inspect_pivot`, `service: true`); paid path
  `src/farmbench/engine/water-operations.ts:600-634` (`servicePivot`, reached via
  `manage_water_ops` at `tools/registry/water-operations.ts:211`)
- **Why it matters:** `inspect_pivot` with `service:true` sets `pivotUniformityPct` to 95
  and reports "uniformity restored to 95" without posting any ledger cost
  (field-work.ts:526,534,547-549). `service_pivot` charges 6,000 c for only +8 points
  (capped at 100). An agent that learns the free path never needs the paid one, and an
  agent that uses the paid one overpays for a weaker result. Same capability, unequal
  gates - the economic variable (uniformity -> delivered depth -> yield) is set by the
  cheaper path.
- **Exact fix:** unify on one authority. Either charge `PIVOT_SERVICE_COST_CENTS` in the
  `inspect_pivot` service branch (and apply the same `PIVOT_SERVICE_GAIN`), or make
  `servicePivot` reuse the `inspect_pivot` restore-to-95 semantics and price. Do not
  leave two outlets.
- **Positive regression:** either outlet charges the same cents and yields the same
  uniformity for the same field.
- **Negative regression:** servicing when `pivotUniformityPct >= 100` -> `ALREADY_CONTAINED`
  in both outlets; insufficient cash -> rejection in both.

## P7-2 - Paid pivot service starts from a fabricated 70% baseline

- **Severity:** Medium (partial mechanic / economic friction)
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/water-operations.ts:610`
- **Why it matters:** `const current = field.pivotUniformityPct ?? 70;` invents a
  baseline for an unmetered pivot, then adds 8 -> 78. 78 is still below the 85 threshold
  where `pivotUniformityFactor` returns 1, so a single paid service leaves the pivot
  clogged and the agent gets no full-delivery benefit for 6,000 c. The 70 is not
  persisted truth.
- **Exact fix:** when `pivotUniformityPct` is undefined, either require a metered
  inspection first (reject with a code naming `inspect_pivot`) or service to the
  maintained band (set 95) rather than 78.
- **Positive regression:** unmetered pivot + service -> uniformity in the maintained
  band (>= 85) or an explicit "inspect first" rejection.
- **Negative regression:** metered pivot at 90% + service -> 95 (capped), still charged once.

## P7-3 - Budget view publishes raw well capacity without the drought cut

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/water-rights.ts:2061-2064`
  (`fieldWaterBudgetView.wellCapacityLpm`); contrast `wellCapacityMm`
  `src/farmbench/engine/water-rights.ts:283`
- **Why it matters:** the status view sums `well.capacityLpm` with no drought discount,
  while feasibility and settlement apply `(1 - droughtSeverity*0.25)`. The agent can
  over-estimate deliverable flow from the budget row. (`waterPriorityAdvisory` does
  publish `droughtSeverity`, so the information is partly available, but the capacity
  number itself is not cut.)
- **Exact fix:** publish the drought-adjusted capacity (or both raw and adjusted) in
  `FieldWaterBudgetView`.
- **Positive regression:** during drought, `wellCapacityLpm` in the view matches the
  capacity used by `wellCapacityMm` at the same severity.
- **Negative regression:** no drought -> adjusted equals raw.

## Summary
- Critical: 0
- High: 1 (P7-1)
- Medium: 1 (P7-2)
- Low: 1 (P7-3)
