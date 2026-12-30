# Stage 5 — Credit timing

## Contract from the docs

- `soilTestNitrateCredit` converts a valid test into a nitrate credit with a
  30-day half-life (`soilTestAgeDays`) only under active growth; invalidated
  analytes yield `null`.
- `settleSoilTestNitrateCredits` applies the credit to field soil nitrogen on
  the night path once the result is available, and stamps the record so it
  cannot be applied twice. No consumer may use a credit before
  `soilTestResultAvailable`.

## Code path verified (live-caller chain)

- Credit helper: `soilTestNitrateCredit` (`src/farmbench/engine/soil-test.ts:490`).
- Night settlement: `settleSoilTestNitrateCredits` (`soil-test.ts:533`) is
  called unconditionally from `settleStripTrialsNight`
  (`src/farmbench/engine/strip-trials.ts:329-334`), which is wired into the
  nightly finance system at
  `src/farmbench/engine/finance-system.ts:187` (phase === 'night').
- Gating: `soil_test` response (`field-work.ts:1307-1315`) computes the credit
  only when `resultsAvailable`; `get_soil_report` (`observe.ts:1018-1028`)
  only computes it when available; `get_corn_mrtn_n_rate_band`
  (`observe.ts:831-846`) filters to available tests;
  `createFertilizerWorkOrder` (`registry-work-orders.ts:1657-1675`) filters to
  available tests.

## What works (seed 1 runtime evidence)

`probes/probe-03-credit-decision.seed1.out`:

- Day 1 (sampling): response has `appliedNitrateCreditKgHa: 0` and
  `resultAvailable: false`; `get_soil_report` has no `nitrateCredit`; the
  MRTN band has `adjustmentsApplied: ['organic_matter']` only and
  `nitrateCredit: { available: false, reason: 'no_valid_completed_nitrate_test' }`.
- Day 2: still pending, still no credit.
- Day 3 (`availableAt`): the report has
  `nitrateCredit: { available: true, measuredKgHa: 47.5875, freshnessFactor: 1,
  creditedKgHa: 47.5875, ageDays: 2, halfLifeDays: 30, activeGrowingConditions:
  false }`; the MRTN band now has `nitrateCredit.available: true` and
  `adjustmentsApplied: ['soil_test_nitrate', 'organic_matter']`.
- The night of day 3 settles once: `nitrateCreditSettlement: { creditedKgHa:
  47.5875, settledAt: { yearIndex: 0, day: 3 } }`.
- A further night (day 4) does not re-settle or re-apply: the settlement object
  is unchanged and `soil.nitrateNitrogenKgHa` remains 55.
- Invalidated-analyte tests return `nitrateCredit: null` (engine probe, see
  [04-noisy-reading.md](04-noisy-reading.md)).

## What is broken or missing

- **Settlement is a top-up, not an addition; the record does not report what
  was actually applied (Low/Medium).** `settleSoilTestNitrateCredits` computes
  `nitrateGapKgHa = max(0, measuredKgHa - soil.nitrateNitrogenKgHa)` and
  `appliedKgHa = min(creditedKgHa, gap)`. At seed 1 the soil pool is 55 kg/ha
  and the sampled measurement is 47.59 kg/ha, so `appliedKgHa = 0` and the
  soil nitrogen is unchanged — yet the record is stamped
  `nitrateCreditSettlement.creditedKgHa = 47.5875`. The agent cannot tell from
  the record whether the soil pool was actually changed. This is intentional
  per `tests/unit/engine/enh-nitrate-credit.test.ts` ("tops the pool up to the
  measured stock instead of stacking it"), so it is a reporting gap rather
  than a digit bug.
- **`soil_test` has a dead immediate-credit branch.** Because turnaround is at
  least one business day, `resultsAvailable` is always false at sampling time;
  the code path that would apply a credit immediately (`field-work.ts:1310-1360`)
  is unreachable in normal play.

## Fixes

- Add `appliedKgHa`, `poolBeforeKgHa`, and `poolAfterKgHa` to
  `nitrateCreditSettlement` (and surface them in `get_soil_report`), so the
  agent can see whether the delayed value moved state. This is a small change in
  `settleSoilTestNitrateCredits` (`soil-test.ts:533-575`) plus a readout field
  in `get_soil_report`.
- Remove or gate the dead immediate-credit branch in the `soil_test` handler.
