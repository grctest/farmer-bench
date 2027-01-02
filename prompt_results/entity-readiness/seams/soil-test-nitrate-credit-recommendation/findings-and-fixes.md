# Findings and fixes

Re-derived on 2026-12-29 from the current tree for
`prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`.

Method: source-only verification. Every finding below is
`source-verified` unless marked otherwise. No runtime probe was performed.

Prior-audit mapping: STN-01 ↔ prior F1, STN-02 ↔ prior F2 / V29-04,
STN-03 ↔ prior F3, STN-04 ↔ prior F4, STN-09 ↔ prior F5,
STN-07 ↔ prior F6. STN-05, STN-06, STN-08 and STN-10 are additional
source-verified findings from this pass.

| Id | Severity | Finding | Evidence class |
|---|---|---|---|
| STN-01 | High | The same measured nitrate is credited twice: `settleSoilTestNitrateCredits` tops the soil pool toward `credit.measuredKgHa` and `authoritativeCreditedNRecommendation` subtracts the same measured value from the MRTN band. | source-verified |
| STN-02 | High | One test yields two freshness-weighted credits: advice and settlement use `field.cropStand !== undefined`, while `createFertilizerWorkOrder` always applies `nitrateCreditDecay`. | source-verified |
| STN-03 | Medium | `soil_test` sampling labour is optional and no work order binds it; owner hours are only recorded when `workerId` is supplied. | source-verified |
| STN-04 | Medium | The `soil_test` handler mutates `finance.cashCents` directly after posting the ledger, bypassing `applyEffects` and its invariant check. | source-verified |
| STN-05 | Medium | A `zoneId`-scoped soil test still measures and credits the whole field; `zoneId` is observability-only. | source-verified |
| STN-06 | Medium | `get_soil_report`'s generated read schema drops `fieldId`/`field_id` even though the handler reads them. | source-verified |
| STN-07 | Low | A dead immediate-credit branch in the `soil_test` handler would add `creditedKgHa` to the pool without stamping `nitrateCreditSettlement`, creating a latent second credit. | source-verified |
| STN-08 | Low | The settlement outcome (`nitrateCreditSettlement`) is never exposed and `appliedKgHa` is not recorded. | source-verified |
| STN-09 | Low | Citation precision: `yield.ts#biologicalYield` does not read nutrient quality; the quality authority is `cumulativeQuality`. | source-verified |
| STN-10 | Low | Soil-test settlement is owned by `settleStripTrialsNight` in the strip-trial module. | source-verified |

## STN-01 — Measured nitrate credited twice (High)

**Where.** `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits`
(`:533-585`, top-up at `:556-566`) and
`src/farmbench/tools/registry/observe.ts:839-868` /
`src/farmbench/tools/registry-work-orders.ts:1667-1710` (recommendation
credit from the same record).

**What happens.** Settlement computes
`nitrateGapKgHa = max(0, credit.measuredKgHa − soil.nitrateNitrogenKgHa)` and
adds `min(credit.creditedKgHa, nitrateGapKgHa)` to the soil pool. The
recommendation path separately subtracts `credit.creditedKgHa` (converted to
lb/ac) from the MRTN band. A record measuring 80 kg/ha on the 55 kg/ha
opening pool produces a 25 kg/ha pool rise **and** a 71.4 lb N/ac credit.
The same measured nitrogen is represented once as physical supply and once
as a rate reduction.

**Fix.** Give the measurement one accounting authority. In
`soil-test.ts#settleSoilTestNitrateCredits`, record `appliedKgHa` on
`nitrateCreditSettlement`, and make the two recommendation callers compute
their credit from a shared helper, e.g.
`soilTestNitrateCreditForRecommendation(record, clock, active)`:
- if `record.nitrateCreditSettlement` exists, credit only
  `max(0, measuredKgHa − settlement.appliedKgHa)` (or zero if the settle
  already represented the stock); or
- stop using `credit.measuredKgHa` as the settlement ceiling and apply only
  the freshness-weighted `creditedKgHa` above a baseline with no
  recommendation subtraction of the same value.

Whichever policy is chosen, the helper must be the single consumer for
`observe.ts:839`, `registry-work-orders.ts:1667` and
`settleSoilTestNitrateCredits`.

**Regression scenarios.**
- Positive: a settled 80 kg/ha test on a 55 kg/ha pool adds 25 kg/ha; the
  recommendation credit is `measured − applied` (55 kg/ha worth), so the
  total N accounted for never exceeds the measurement.
- Negative: a second settlement returns the same state; a record with a
  `nitrateCreditSettlement` already present adds no pool N and its
  recommendation credit stays unchanged.

## STN-02 — Two freshness rules for one test (High)

**Where.** `src/farmbench/tools/registry/observe.ts:839-848` vs
`src/farmbench/tools/registry-work-orders.ts:1667-1681`; the settlement uses
the advice predicate at `src/farmbench/engine/soil-test.ts:551-556`.

**What happens.** Advice and settlement set
`activeGrowingConditions = field.cropStand !== undefined`, so on bare ground
`freshnessFactor` stays `1` for any age. The fertiliser order builder calls
`soilTestNitrateCredit(latest, clock, false)` and then unconditionally applies
`nitrateCreditDecay(...)`. With a 60-day-old test and no stand the readout
says the full credit and the order warns with half of it.

**Fix.** Add one shared helper in `src/farmbench/engine/soil-test.ts`
(e.g. `soilTestNitrateCreditForDecision(record, clock, activeGrowingConditions)`
returning `{ measuredKgHa, freshnessFactor, creditedKgHa, ageDays,
halfLifeDays, lbPerAcre }`), route `observe.ts:839` and
`registry-work-orders.ts:1667` through it with the same predicate, and
delete the inline `nitrateCreditDecay` branch in
`createFertilizerWorkOrder`.

**Regression scenarios.**
- Positive: with a 60-day-old completed test and no stand, `get_corn_mrtn_n_rate_band`
  and `fertilise_field`'s `decayedNitrateCreditLbPerAcre` are equal; with a
  stand, both halve at 30 days.
- Negative: a pending test (`soilTestResultAvailable === false`) and a test
  with `invalidatedAnalytes: ['nitrateNitrogenPpm']` yield zero in both
  paths.

## STN-03 — Optional sampling labour, no work order (Medium)

**Where.** `src/farmbench/tools/registry/field-work.ts:1207-1272`
(`soil_test` handler, `workerId` optional) — no `WorkOrderOperation` exists
for sampling (`src/farmbench/engine/scheduler/work-orders.ts:71-105`).

**What happens.** A `soil_test` without `workerId` charges no owner hours and
creates no work order; sampling labour is free. With a `workerId`, hours are
recorded directly on the worker rather than through a schedulable order.

**Fix.** In the `soil_test` handler, record owner hours with
`recordOperatorHoursWorked` when no worker is bound (using the same
`workerHours` already computed), or introduce a `soil_sample` work-order
operation. If sampling is meant to require hired labour, drop the optional
path and return `ENABLING_TOOL_REQUIRED` with `enablingTool: 'hire_worker'`.

**Regression scenarios.**
- Positive: a `soil_test` call with no `workerId` still records owner hours
  (or is refused with an enabling tool); a call with a `workerId` charges
  that worker's hours and respects the daily cap.
- Negative: a worker already at their daily cap is refused with
  `OPERATOR_EXHAUSTED` and no state or cash change occurs.

## STN-04 — Ledger-bypassing cash update (Medium)

**Where.** `src/farmbench/tools/registry/field-work.ts:1283-1326` and the
return state `:1335-1368`; contrast `src/farmbench/engine/effects.ts:108-143`.

**What happens.** The handler calls `postLedgerEntry` directly and then
writes `finance: { cashCents: state.finance.cashCents - test.costCents }`
instead of letting the effect layer derive cash from the ledger. The
post-write invariant check in `applyEffects` is skipped.

**Fix.** Replace the manual ledger/cash block with
`applyEffects(state, [{ type: 'post', memo: 'Soil testing', entries: [...] }])`
(and spread the remaining field mutation after it), so cash is always
`accountBalanceCents(ledger, 'cash')`.

**Regression scenarios.**
- Positive: after `soil_test`, `get_finance().cashCents === accountBalanceCents(state.ledger, 'cash')`.
- Negative: with `cashCents < test.costCents` the handler returns
  `INSUFFICIENT_FUNDS` and neither ledger nor cash changes.

## STN-05 — Zone-scoped test is field-wide (Medium)

**Where.** `src/farmbench/tools/registry/field-work.ts:1185-1205` (uses
`field.acres` and `field.soil` regardless of `zoneId`);
`src/farmbench/engine/soil-test.ts:355-443` stores `zoneId` only.

**What happens.** `soil_test` advertises "Optional zoneId scopes the read to
one zone", but the composite count, measured soil, and the resulting
`soilTestNitrateCredit` are all field-wide. A zone test cannot produce a
zone-level credit.

**Fix.** In the `soil_test` handler, resolve the zone record and size
composites from `zone.acres` and the zone soil aggregate; or, if zone-level
credit is out of scope, reject `zoneId` with an `UNSUPPORTED` code and remove
the claim from the description.

**Regression scenarios.**
- Positive: a `zoneId` test reports `compositeAreasAcres` summing to the
  zone's acres and the credit is bounded to the zone.
- Negative: an unknown `zoneId` returns `ZONE_NOT_FOUND` with no charge
  (current behaviour must be preserved).

## STN-06 — `get_soil_report` drops `fieldId`/`field_id` (Medium)

**Where.** `src/farmbench/tools/registry/observe.ts:976-982` (no explicit
`inputSchema`, description omits "field"); filter at
`src/farmbench/tools/registry.ts:331-390` (`readToolArgKeys`).

**What happens.** `get_soil_report`'s description never names a field, so
the generated read schema removes `fieldId`/`field_id`. Supplying a field
filter fails provider validation even though the handler reads it.

**Fix.** Give `get_soil_report` an explicit
`inputSchema: schemaWithExtraArgs('get_soil_report', 'observe', { fieldId: {...}, field_id: {...} })`,
or add "field" to its description so `readToolArgKeys` keeps the keys.
Apply the same to the `get_soil_status` alias.

**Regression scenarios.**
- Positive: `get_soil_report({ fieldId: 'F-001' })` returns only that
  field's tests.
- Negative: `get_soil_report({ fieldId: 'NOPE' })` returns
  `VALIDATION_ERROR`.

## STN-07 — Latent second credit mutation (Low)

**Where.** `src/farmbench/tools/registry/field-work.ts:1307-1356`
(`resultsAvailable ? soilTestNitrateCredit(...) : null` then
`applyNutrientFlux(...)` without stamping `nitrateCreditSettlement`).

**What happens.** `soilTestResultAvailable` is always false immediately after
`createSoilTestRecord` (turnaround ≥ 1 business day), so the branch is dead.
If a record's `availableAt` ever resolved to the sampling tick (or the
predicate changed), the handler would add `creditedKgHa` at submission and
`settleSoilTestNitrateCredits` would add it again at Night.

**Fix.** Delete the unreachable credit branch in the `soil_test` handler and
always return `appliedNitrateCreditKgHa: 0` at sampling; if same-day results
are ever wanted, stamp `nitrateCreditSettlement` in that branch.

**Regression scenarios.**
- Positive: a synthetic record whose `availableAt <= clock` gets its credit
  exactly once across the handler and Night settlement.
- Negative: a normal record returns `appliedNitrateCreditKgHa: 0` and the
  Night pass applies the credit once.

## STN-08 — Settlement outcome not disclosed (Low)

**Where.** `src/farmbench/engine/soil-test.ts:171-174` and `:571-575`;
`src/farmbench/tools/registry/observe.ts:1023-1160`.

**What happens.** `nitrateCreditSettlement` carries only `creditedKgHa` and
`settledAt`. The actual `appliedKgHa` is a local variable; no read tool
exposes the settlement. An agent cannot tell whether the pool moved or
whether the top-up was zero.

**Fix.** Extend `nitrateCreditSettlement` with `appliedKgHa`, `poolBeforeKgHa`
and `poolAfterKgHa`, update `assertSoilTestRecord` to validate them, and
surface the record in `get_soil_report`.

**Regression scenarios.**
- Positive: after Night settlement the soil report shows the applied kg/ha
  and the pool delta.
- Negative: when the pool is already ≥ the measurement, `appliedKgHa` is 0.

## STN-09 — Quality-consumer citation (Low)

**Where.** `src/farmbench/engine/yield.ts:29-34`.

**What happens.** `biologicalYield(potential, dailyQualityProduct)` is a
scalar multiply; it never reads `nutrientQuality`. The nutrient path enters
through `cumulativeQuality`, produced by `dailyQualityProduct` in
`phenology.ts:882`. The prompt's endpoint citation is accurate but the
intermediate authority should be named.

**Fix.** No code change. Document the chain (or correct the citation) to
`crop-nutrients.ts#applyCropNutrientUptake` → `phenology.ts#dailyQualityProduct`
→ `seasonQualityIndex` → `yield.ts#biologicalYield` /
`crop-quality.ts#grainTestWeightBand`.

**Regression scenarios.**
- Positive: raising nitrogen sufficiency raises `cumulativeQuality` and
  `biologicalYield` for the same `yieldPotentialPerAcre`.
- Negative: a zero-nitrate-stress stand yields identically to the baseline;
  no double-multiplication appears.

## STN-10 — Settlement ownership in the strip-trial module (Low)

**Where.** `src/farmbench/engine/strip-trials.ts:329-336`
(`settleStripTrialsNight` calls `settleSoilTestNitrateCredits`).

**What happens.** Soil-test settlement is coupled to the strip-trial Night
function. A refactor that returns early from that function would silently
disable the credit.

**Fix.** Call `settleSoilTestNitrateCredits` from its own Night step in
`src/farmbench/engine/finance-system.ts` (next to `settleStripTrialsNight`)
and remove it from `settleStripTrialsNight`.

**Regression scenarios.**
- Positive: a Night tick with no strip trials still settles an available
  soil test.
- Negative: the settlement remains idempotent and unchanged for runs with
  strip trials.

## Severity summary

- Critical: 0
- High: 2 (STN-01, STN-02)
- Medium: 4 (STN-03, STN-04, STN-05, STN-06)
- Low: 4 (STN-07, STN-08, STN-09, STN-10)

## Implementation status (2027-01-02)

Every finding was re-checked against the current tree before editing. STN-02,
STN-06, STN-07 and STN-08 were already resolved in the current source
(single `soilTestNitrateCreditForDecision` rule, explicit `get_soil_report`
`fieldId` schema, `appliedNitrateCreditKgHa: 0` at sampling, and
`appliedKgHa`/`poolBeforeKgHa`/`poolAfterKgHa` on the settlement) and are
confirmed here with the regressions below.

| Id | Severity | Status | Files / symbols changed |
|---|---|---|---|
| STN-01 | High | Implemented and verified | `src/farmbench/engine/soil-test.ts#soilTestNitrateCreditForRecommendation` (new), `#soilTestNitrateCreditForDecision`, `#settleSoilTestNitrateCredits`; `src/farmbench/tools/registry/observe.ts` band + soil report; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` |
| STN-02 | High | Already resolved in tree; verified | `soilTestNitrateCreditForDecision` (single freshness rule) used by band, order, soil report and settlement |
| STN-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` `soil_test` handler: owner hours via `addOwnerHours`, `ownerDailyHourCeiling` refusal (`NO_OPERATOR`, `enablingTool: hire_worker`), `workerHours`/`workerSource` in response |
| STN-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/field-work.ts` `soil_test` handler: ledger posted through `applyEffects` so `finance.cashCents` is derived from `accountBalanceCents(ledger, 'cash')` |
| STN-05 | Medium | Implemented and verified | `src/farmbench/engine/soil-test.ts#soilTestScopeShare` (new), `#soilTestNitrateCreditForDecision`, `#settleSoilTestNitrateCredits`, `#assertSoilTestRecord`; `src/farmbench/tools/registry/field-work.ts` `soil_test` handler (zone acres + description) |
| STN-06 | Medium | Already resolved in tree; verified | `get_soil_report` explicit `inputSchema` with `fieldId`/`field_id` + description |
| STN-07 | Low | Already resolved in tree; verified | `soil_test` returns `appliedNitrateCreditKgHa: 0`; no immediate-credit branch |
| STN-08 | Low | Already resolved in tree; verified | `nitrateCreditSettlement.appliedKgHa`/`poolBeforeKgHa`/`poolAfterKgHa`, validated by `assertSoilTestRecord`, surfaced by `get_soil_report` |
| STN-09 | Low | Implemented (documentation); verified | No code change; chain documented here and in the stage-5 report (`applyCropNutrientUptake` → `dailyQualityProduct` → `seasonQualityIndex` → `biologicalYield` / `grainTestWeightBand`) |
| STN-10 | Low | Implemented and verified | `src/farmbench/engine/finance-system.ts` new `soilTests` Night pass; `src/farmbench/engine/strip-trials.ts#settleStripTrialsNight` no longer calls `settleSoilTestNitrateCredits`; `tests/unit/engine/night-pass-order.test.ts` pinned order updated |

### STN-01 — one measurement, one accounting authority

`soilTestNitrateCreditForRecommendation(record, clock, fieldAcres?)` computes
the decision credit and, when the record already carries a
`nitrateCreditSettlement`, nets the stamped `appliedKgHa` out of the measured
stock before re-applying the freshness factor. `get_corn_mrtn_n_rate_band`,
`get_soil_report` per-test `nitrateCredit` and `createFertilizerWorkOrder` all
consume this helper, so the pool top-up plus the recommendation credit can no
longer exceed the single measurement. `soilTestNitrateCreditForDecision`
remains the settlement-side authority.

### STN-03 — owner sampling labour is charged

An unbound `soil_test` now adds the computed sampling `workerHours` to
`extendedSystems.wellbeing.workedHoursToday` (`addOwnerHours`) and refuses
with `NO_OPERATOR` + `enablingTool: hire_worker` when the owner's daily
ceiling would be exceeded. The response publishes `workerHours` and
`workerSource` (`owner` / `hired`). A bound `workerId` path is unchanged
(charges the worker's shift and respects the daily cap).

### STN-04 — cash follows the ledger

The handler posts the soil-testing debit/credit through `applyEffects`, which
derives `finance.cashCents` from `accountBalanceCents(ledger, 'cash')` and
runs `assertStateInvariants`; the manual ledger/cash write was removed.

### STN-05 — zone scope is real

A `zoneId`-scoped `soil_test` resolves the zone, sizes its composites from the
zone's acres (`zone.acres`) and stores `zoneId`. `soilTestScopeShare` returns
the sampled share (`zone acres / field acres`) for a zoned record;
`soilTestNitrateCreditForDecision` scales `creditedKgHa` by that share, and
`settleSoilTestNitrateCredits` multiplies the pool gap by the share. The
record invariant accepts a zone-scoped composite set whose sampled acres are
bounded by the parent field's acres. Unknown `zoneId` still returns
`ZONE_NOT_FOUND` before any charge.

### STN-10 — soil-test settlement owns a Night pass

`FINANCE_NIGHT_PASSES` gains a `soilTests` pass (`settleSoilTestNitrateCredits`)
immediately before `stripTrials`; `settleStripTrialsNight` no longer calls the
soil-test settlement (so a strip-trial early return cannot disable it). The
pinned pass-order test was updated.

### Regression evidence

New test file `tests/unit/entity-readiness/seams-soil-test-nitrate-credit-recommendation.test.ts`
covers STN-01, STN-03, STN-04, STN-05 and STN-10 (9 tests). STN-02 is covered
by the existing `V29-04` test and STN-06 by the existing
`get_soil_report and its alias both accept fieldId` test.

### Golden / reference artifacts affected (not regenerated)

- `docs/reference/tools.json`, `docs/reference/tools/field-work.json`: the
  `soil_test` description and response now include zone-share scoping and
  owner-hours fields (`workerHours`, `workerSource`).
- `docs/reference/observation-delta-seed1.json` / nightly observation
  baselines: `nightPassOrder.finance` gains the `soilTests` pass id.
- Any reference replay hashes that include a `soil_test` invocation change
  because owner hours are now charged and the description/schema changed.

These are documentation/reference artifacts; they were not regenerated per the
task's instruction not to run `bun run golden:update`, `bun run reference:year`
or `bun run api:manifest`.
