# Stage 6 — Dating and staleness

## Contract from the docs

- `lat.md/information-programs.md#Information dating`: information artifacts
  carry their own 365-day date arithmetic so staleness is explicit;
  `infoNotExpired` decides freshness. Soil-test nitrate credits are called out
  as a separate timing seam: `soilTestResultAvailable` gates on seeded
  business-day turnaround, `soilTestAgeDays` decays freshness by calendar
  days, both on the same 365-day basis but outside `infoNotExpired`.
- `get_soil_report` must expose enough dating for the agent to see how old a
  result is, including the age and validity window.

## Code path verified (live-caller chain)

- `soilTestAgeDays` (`src/farmbench/engine/soil-test.ts:470`) uses absolute
  `yearIndex * 365 + day` arithmetic and is published by
  `get_soil_report` (`observe.ts:1061`).
- `soilTestResultAvailable` (`soil-test.ts:446`) compares the same absolute
  day basis.
- `soilTestNitrateCredit` (`soil-test.ts:490`) decays with
  `0.5 ** (ageDays / 30)` only when the caller passes
  `activeGrowingConditions: true`; the report sets that from
  `field.cropStand !== undefined` (`observe.ts:1024-1028`).

## What works (seed 1 runtime evidence)

`probes/probe-04-pending-and-scout.seed1.out` / `probe-03...out`:

- On day 3 morning with `sampledAt: { 0, 1 }` and `availableAt: { 0, 3 }`, the
  report publishes `ageDays: 2`, `status: 'complete'`, and
  `validityWindowDays: { minimum: 730, maximum: 1460, status: 'provisional
  guidance; age is reported without expiry enforcement' }`.
- `availableAt` is exposed and matches the turnaround; the agent can see the
  date arithmetic without reading source.
- The 30-day half-life is visible (`halfLifeDays: 30`) and is applied when a
  crop stand exists (source chain; the seed-1 pass had a bare field so
  `activeGrowingConditions: false` and `freshnessFactor: 1`).

## What is broken or missing

### A. Bare-ground tests never decay (Medium)

`get_corn_mrtn_n_rate_band` passes `field.cropStand !== undefined` as
`activeGrowingConditions` (`observe.ts:842`), while
`soilTestNitrateCredit` returns `freshnessFactor = 1` whenever that is false.
Most N-rate decisions for a new crop are made on bare ground before planting,
so a soil test sampled months earlier still receives its full nitrate credit in
the MRTN band. The age is displayed, but nothing decays, expires, or flags the
test as stale even though `validityWindowDays` says 730–1,460 days is only
"provisional guidance; age is reported without expiry enforcement".

**Fix:** decay the nitrate credit by `soilTestAgeDays` regardless of crop
presence (the `activeGrowingConditions` flag currently suppresses decay when
it should perhaps only gate a growth-uptake discount). If the bare-ground rule
is intentional, at minimum publish a `stale` flag when
`ageDays > validityWindowDays.maximum` and include the decay assumption in the
readout.

### B. Two advisory consumers disagree on the same test (Medium)

- `get_corn_mrtn_n_rate_band` (`observe.ts:842`) uses the raw
  `soilTestNitrateCredit(..., field.cropStand !== undefined)`, so on bare
  ground old tests get full credit.
- `createFertilizerWorkOrder` (`registry-work-orders.ts:1657-1675`) always
  computes `measuredNitrateCredit` with `false`, then applies
  `nitrateCreditDecay(..., ageDays, halfLifeDays)` itself.

The same available test therefore produces a different N credit in the MRTN
readout and the fertilizer work-order warning. The agent cannot reconcile the
two advisories.

**Fix:** route both consumers through one `soilTestNitrateCreditForDecision`
helper that applies the same decay (and the same active-growth condition).
`registry-work-orders.ts` should reuse the band's credit instead of re-deriving
it with a second formula.

## Fixes summary

- Make staleness explicit and enforced in the decision readouts (decay every
  test by age; publish `stale` and `staleAfterDays`).
- Collapse the two credit derivations into one shared helper.
