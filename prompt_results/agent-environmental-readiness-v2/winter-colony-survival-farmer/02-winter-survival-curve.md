# Stage 2 - Winter survival curve

The day-365 loss draw and the calibrated band behind it.

Evidence: **source-verified** unless labelled. No runtime probe was run.

## What works

- At day 365 **Night**, once per `yearIndex`, each colony is kept or removed by
  an independent seeded roll against
  `winterLossFraction({feedDeficitKg, rationKg, miteLevel, queenStatus})`
  (bees.ts:1584-1654). The base is the midpoint of
  `CALIBRATED_APIARY.winterLossPct` (25-35%, calibrated-livestock.ts:505-516),
  plus `0.2 * feedShare`, `0.25 * miteShare` and `+0.15` for a queenless
  colony, capped at 0.9 (calibrated-livestock.ts:584-601).
- The loss is applied once per year (`winterLossAppliedYearIndex`), an
  `APIARY_WINTER_LOSS` notice reports removed vs expected survivors, removed
  colonies' book value is written off through the ledger (bees.ts:1628-1694),
  and accepted pollination contracts naming a removed colony are cancelled with
  a once-keyed booking-deposit refund and an `APIARY_CONTRACT_CANCELLED` notice
  (bees.ts:1890-1904, 968-1049).
- Survivors keep their colony state and get `springSurvivors` stamped
  (bees.ts:1637-1641).
- `apiaryWinterSurvivors` is used in the notice as an explicitly advisory
  expectation (bees.ts:1594, 1651).

## Gaps for an agent

- **The roll ignores colony health and population** - a collapsed colony has
  the same survival chance as a strong one - **N7, Medium**.
- **The band floor is unreachable**: the base is the 30% midpoint and all terms
  are additive, so the best case is 30%, never the calibrated 25% - **N8, Low**.
- **The advisory helper is documented as the settlement authority** in
  `lat.md/environmental-systems.md`:55 - **M1 (prior), Low**.
- **Dead colonies persist and count in the denominator**; `springSurvivors <= 0`
  is unreachable - **N9, Low**.
- There is still no committed scenario that runs a populated apiary through
  this draw - **N1, High**.

## Verdict

**Functional in settlement.** The loss is a real per-colony seeded draw with a
calibrated base, real write-off and contract reconciliation. Its inputs are
narrow (no strength term) and its published band is half-inert, but the
mechanic is not cosmetic.
