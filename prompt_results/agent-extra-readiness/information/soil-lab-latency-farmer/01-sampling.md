# Stage 1 — Sampling (`soil_test`)

## Contract from the docs

- `lat.md/precision-agronomy.md#Soil testing`: each composite costs
  `SOIL_TEST_COST_CENTS_PER_COMPOSITE` = 1,500¢; `soilTestCompositeCount` is
  `max(1, ceil(acres/20))` standard (15 cores, 15 cm) or `/2.5` with 7 cores in
  `precision_grid`. `assessSoilTestSamplingConditions` flags recent fertilizer or
  manure (<28 days, invalidates all analytes), WFPS > 0.9 or >50 mm rain in 7
  days (invalidates nitrate) and doubles uncertainty. The `soil_test` tool
  validates but ignores caller-supplied `samplingConditions`, deriving them from
  farm state via `soilTestSamplingConditions`.

## Code path verified (live-caller chain)

`soil_test` tool → `fieldWorkToolEntries` (`src/farmbench/tools/registry/field-work.ts:1072`)
→ `soilTestSamplingConditions` (`src/farmbench/tools/registry/field-work-advisory.ts:297`)
→ `createSoilTestRecord` (`src/farmbench/engine/soil-test.ts:355`)
→ `soilTestCompositeCount` (`src/farmbench/engine/soil-test.ts:229`),
`assessSoilTestSamplingConditions` (`:260`),
`soilTestTurnaroundDays` (`:320`), `addSoilTestBusinessDays` (`:328`).

The tool then posts a ledger entry (`professional_fees` debit / `cash` credit)
and persists the `SoilTestRecord` on `field.soilTests`.

## What works (seed 1 runtime evidence)

From `probes/probe-01-sampling-turnaround.seed1.out`:

- `soil_test` is registered and callable through the dispatcher.
- 40-acre field, standard mode → `compositeCount: 2`, `compositeAreasAcres:
  [20, 20]`, `coresPerComposite: 15`, `costCents: 3000`
  (`2 × 1500`). Cash delta is exactly `-3000`; the ledger posting is
  `professional_fees` 3000 / `cash` 3000 (`POST-000002`, memo `Soil testing`).
- `samplingConditions` are derived from state and persisted:
  `{ daysSinceFertilizerApplication: null, daysSinceManureApplication: null,
  waterContentFraction: 0.14, saturationFraction: 0.4,
  precipitationPastSevenDaysMm: 0, precipitationHistoryDays: 0 }`.
- Caller-supplied `samplingConditions` are validated, then ignored and echoed:
  the response contains `ignoredArgs: ['samplingConditions']` and
  `samplingConditionsSource: 'field_state'`, and the stored record keeps the
  state-derived conditions (not the caller's).
- No instant ground truth: the sampling response has `resultAvailable: false`,
  `appliedNitrateCreditKgHa: 0`, and field `soil.nitrateNitrogenKgHa` is
  unchanged (55 before and after).
- `precision_grid` charges `16 × 1500 = 24000¢` for 40 acres (`probe-02...`,
  `compositeCount: 16`, `costCents: 24000`) and returns `prescriptionsPending:
  true` instead of the published zones.

## What is broken or missing

- **`scout_field_visit` cannot vary sampling conditions.** The prompt persona
  suggests varying sampling conditions with `scout_field_visit`, but
  `soilTestSamplingConditions` reads only `workOrders` (completed `fertilize`
  orders), `manureApplicationRecords`, `soil.waterMm` and recent weather. In
  `probe-04-pending-and-scout.seed1.out`, a `scout_field_visit` on day 1 leaves
  the stored conditions byte-identical and leaves `soil.waterMm` at 140.
  Sampling-condition variation is real and state-derived, but no agent action
  besides applying fertilizer/manure (or waiting for rain) can move it.
- **`soil_test` carries a dead instant-credit branch.** `field-work.ts:1307`
  computes `resultsAvailable` immediately after `createSoilTestRecord`, which is
  always false because turnaround is ≥1 business day; the branch that calls
  `soilTestNitrateCredit` and `applyNutrientFlux` at sampling time is unreachable
  in normal play. Harmless today, but it is dead wiring around the exact credit
  contract the audit is checking.

## Fixes

- Documentation/tests: state explicitly that sampling conditions are
  state-derived (fertilizer/manure timing, soil water, weather) and that
  `scout_field_visit` is observation-only. Optionally add a read-only
  `get_soil_sampling_conditions` preview so an agent can time a sample without
  guessing.
- Remove the unreachable `nitrateCredit` / `applyNutrientFlux` branch at
  sampling time from `fieldWorkToolEntries`' `soil_test` handler, or gate it
  clearly behind a record that is already available.
