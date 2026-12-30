# Stage 7 — Decision use

## Contract from the docs

- `lat.md/precision-agronomy.md#Soil testing`: decision use remains advisory.
  `get_corn_mrtn_n_rate_band` subtracts a completed, available test's credit
  from the MRTN min/max (`adjustmentsApplied: ['soil_test_nitrate']`), and
  `createFertilizerWorkOrder` reads the latest available test for its
  corn-on-corn N recommendation and warns when a requested rate falls below
  it, but does not override that rate; the agent remains responsible for rate
  selection.

## Code path verified (live-caller chain)

- `get_corn_mrtn_n_rate_band` (`src/farmbench/tools/registry/observe.ts:761`)
  filters `field.soilTests` by `soilTestResultAvailable`, computes
  `nitrateCredit` with `soilTestNitrateCredit`, converts to lb/ac, and feeds
  `authoritativeCreditedNRecommendation`
  (`src/farmbench/engine/nutrient-recommendations.ts:463`) which subtracts the
  applied credits from the MRTN band (`cornNitrogenRecommendation`, `:579`).
- `fertilise_field` (`field-work.ts:596`) delegates to
  `createFertilizerWorkOrder` (`registry-work-orders.ts:1406`). That function
  reads the latest available test, derives the corn credit, and only appends a
  `corn_underfed` warning when the caller-supplied rate is below the credited
  recommendation (`:1694-1714`); it never changes `rateValue`.
- The MRTN response reports `adjustmentsApplied`, `creditKinds`,
  `nitrateCredit` and `limitation`.

## What works (seed 1 runtime evidence)

`probes/probe-03-credit-decision.seed1.out`:

- Before the result is available (and while pending):
  `minimumRateLbNPerAcre: 167`, `maximumRateLbNPerAcre: 200`,
  `adjustmentsApplied: ['organic_matter']`,
  `nitrateCredit: { available: false, reason: 'no_valid_completed_nitrate_test' }`.
- After availability (day 3, no crop):
  `baseMinimumRateLbNPerAcre: 185`, `baseMaximumRateLbNPerAcre: 218`,
  `minimumRateLbNPerAcre: 124.5434318375`,
  `maximumRateLbNPerAcre: 157.5434318375`,
  `adjustmentsApplied: ['soil_test_nitrate', 'organic_matter']`,
  `nitrateCredit: { available: true, measuredKgHa: 47.5875, lbPerAcre:
  42.4565681625, ageDays: 2 }`.
- So the available test does change the decision readout: the band drops by
  the nitrate credit (plus the already-applied organic-matter credit) only
  after availability. Before availability the band is unchanged.
- `get_soil_report` also exposes `appliedNitrateCreditKgHa` on the test result
  (`field-work.ts:1393`) and the credited rate is labelled advisory.

## What is broken or missing

### A. The credit never changes the rate that `fertilise_field` books (Medium, by design per docs)

The prompt asks whether the credit changes a real `fertilise_field` nitrogen
rate. It does not. `createFertilizerWorkOrder` computes the credited
recommendation but `rateValue` comes from `input.rate_lb_ac` (or a planned
variable-rate prescription). The credit only appears in:
- the advisory MRTN band (`get_corn_mrtn_n_rate_band`), and
- a `corn_underfed:rate_<x>_below_credited_rate_<y>` warning for a planted corn
  crop whose previous crop is corn/soybean/alfalfa
  (`registry-work-orders.ts:1694-1714`).

Before planting, or for any other crop/rotation, no warning fires and the
credit has zero effect on the booked rate. This is the "advisory seam" the
prompt asks us to test, and it is real: an agent can ignore the band and book
the same N rate with or without the test.

**Fix (if the benchmark wants the credit to bind):** in
`createFertilizerWorkOrder`, when `productId === 'fertilizer-n'` and the
caller omits a rate, default to the credited recommendation (and echo
`creditedRateLbNPerAcre`), or reject rates below the credited minimum with a
structured reason. If advisory-only is intentional, move the MRTN band into the
`fertilise_field` response so an agent that never calls the separate read still
sees the credit before booking.

### B. The corn warning requires a planted crop and known previous crop (Low)

The warning block at `registry-work-orders.ts:1694` requires
`currentCropId === 'corn' || 'corn_early'` and
`recommendationPreviousCrop` in `{corn, soybean, alfalfa}`. A pre-plant
fertilizer booking (the common case for this lens) never triggers it, even
when the caller books a rate far below the credited MRTN minimum.

**Fix:** emit the credit and any under-application warning for
`fertilizer-n` regardless of whether a crop stand exists, using the previous
crop / field history when available.

### C. `fertilise_field` rejects the camelCase rate alias (Low)

During the runtime probe, `fertilise_field` with `rateLbPerAcre: 100` returned
`VALIDATION_ERROR` ("must have required property 'rate_lb_ac'"); the schema
requires the snake_case spelling while the handler reads all aliases. The tool
description does say `rate_lb_ac`, so this is consistent with the docs but is a
paper cut for agents that infer camelCase (compare `soil_test` which accepts
both).

**Fix:** include `rateLbPerAcre`/`ratePerAcre` in the `fertilise_field`
`inputSchema` (or rely on the standard alias expansion).
