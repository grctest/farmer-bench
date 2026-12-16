# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Observed mycotoxin risk can differ from settled risk

- **Where:** `src/farmbench/engine/observe-views-slices.ts` (observation index
  built with a provisional 20 °C grain temperature when the lot has none) versus
  `src/farmbench/engine/drying.ts#effectiveGradeForLot` (settlement index reads
  `lotBinTemperatureC(lot)` and the persisted co-storage mates).
- **Observed:** the agent's displayed `mycotoxinRiskIndex` and `sampleGradeSuspected`
  are computed from a different temperature/mate set than the grade gate. A lot
  can display below the 50 threshold yet settle as sample (or the reverse).
- **Fix:** have the observation call the same `ownMycotoxinRiskForSale` +
  `coStoredMycotoxinRisk` path the settlement uses (or publish both
  `displayIndex` and `settlementIndex` with labels).

## F2 (Low) — Residue draw re-rolls on a later day

- **Where:** `src/farmbench/engine/food-safety.ts#residueTestOutcome` (coordinate
  includes `clock`).
- **Observed:** the same lot on the same day is stable, but selling on another day
  draws again; an agent can retry after a failure (though the failed result is
  persisted on the lot once tested, which largely closes this).
- **Fix:** key the draw on `productId:lotId` alone once a persisted result exists
  (already done for persisted results); document the retry-on-new-day behavior.

## F3 (Low) — No committed avoidance-payoff probe

- **Where:** `docs/reference/scripted-year-baseline.json` lens set.
- **Observed:** penalties are priced but no artifact records compliant vs.
  breached harvest outcomes.
- **Fix:** add a deterministic integration fixture (harvest inside vs. outside a
  PHI window and wet-held vs. dried) asserting grade and settled cents.

## Non-findings (checked, no defect)

- PHI breach forces sample grade at harvest, with a recorded violation.
- Mycotoxin risk ≥ 50 forces sample grade at every grain outlet.
- `GRADE_DISCOUNTS` prices sample at 15% and is applied by both settlement helper families.
- Incomplete traceability is a hard refusal for tested products and in the shared consumption gate.
- A failed residue test rejects the sale and posts a 30,000-cent fine.
