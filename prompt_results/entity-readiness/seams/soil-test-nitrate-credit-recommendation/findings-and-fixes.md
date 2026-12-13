# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Evidence is source-only; runtime behaviour is not re-probed.
Counts: Critical 0 - High 0 - Medium 3 - Low 3.

---

## F1 (Medium) - Night settlement writes the measured nitrate back into the pool it was sampled from, and the recommendation credits the same measurement

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/soil-test.ts:551-562` (gap cap and
  `applyNutrientFlux`), `:563-570` (stamp), `src/farmbench/engine/soil.ts:747-788`
  (flux raises `nitrateNitrogenKgHa`), `src/farmbench/engine/nutrient-recommendations.ts:608`,
  `:629-635` (same credit subtracted from the rate).
- Why it matters: `measureComposite` reads the field's own pool
  (`soil-test.ts:790-793`); settlement later tops that same pool back up to the
  measured stock after uptake (`applied = min(credited, measured - current)`), so
  the measured nitrate supports crop uptake twice - once as the sampled pool and
  once as the top-up. The recommendation simultaneously subtracts the same
  measurement from the N rate, so the farm gets a lower fertilizer rate *and* a
  restored pool. A second test repeats the top-up from a new measurement that
  includes the restored N. The cap at `:551-555` bounds each top-up (the pool
  never exceeds the measurement) and a settlement right after the 1-3 business
  day turnaround usually has a small gap, which is why this is Medium rather
  than High; but a noisy high measurement is injected as real N and repeated
  testing accumulates it.
- Exact fix: do not write the measured nitrate into the pool. Keep the
  settlement as a stamp/observation only, or settle only the net N not already
  represented in the pool (measured minus the modelled pool baseline, floored at
  zero), and make the recommendation and settlement read one function so the
  same measurement is never both subtracted from the rate and added to the pool.
- Positive regression: sample, run a Night settlement, assert
  `soil.nitrateNitrogenKgHa` is unchanged (or rises by at most modelled
  mineralisation), and that a second test on an unchanged field settles nothing
  extra.
- Negative regression: a test with invalidated nitrate settles no credit
  (`soil-test.ts:490-505`), and a replay of the same record is a no-op
  (`:539-544`).

---

## F2 (Medium) - Freshness of the same test is computed differently by advice, order and settlement

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/observe.ts:760-773` versus
  `src/farmbench/tools/registry-work-orders.ts:1449-1464` versus
  `src/farmbench/engine/soil-test.ts:514-517`, `:545-549`; also
  `src/farmbench/tools/registry/field-work.ts:1267-1281`.
- Why it matters: `soilTestNitrateCredit` sets `freshnessFactor = 1` when there
  is no standing crop (`soil-test.ts:514-517`). Advice, the soil-test result
  echo and Night settlement use that stand-gated value; the fertiliser order
  path calls it with `false` and then always applies
  `nitrateCreditDecay(measured, age, halfLife)` (`registry-work-orders.ts:1452-1464`).
  An old test on a bare field is fully credited where the pool is settled and
  displayed, but decayed where the N rate is enforced - the agent sees a credit
  the order does not honour (or vice versa).
- Exact fix: expose one function, e.g.
  `effectiveSoilTestNitrateCredit(record, clock, { growing })`, owning the
  freshness rule, and call it from `observe.ts`, `registry-work-orders.ts`,
  `field-work.ts` and `settleSoilTestNitrateCredits`.
- Positive regression: for a fixed test and clock, advice `creditedKgHa`, order
  `soilNitrateLbNPerAcre` (converted) and the settled amount agree within
  rounding.
- Negative regression: half-life stays 30 days and a stale test on a growing
  crop is decayed by all paths.

---

## F3 (Medium) - Soil-test sampling labour is optional: no operator and no work order

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/field-work.ts:1166-1236`.
- Why it matters: `workerId` is optional; with no worker bound, `worker` is
  `undefined`, `sampledWorker` is `undefined` and no hours, fatigue or wage are
  recorded, so a test can be taken with zero labour or capacity cost for the lab
  fee only. The prompt's stage rubric expects a work order binding the sampling
  labour. Owner time is not charged either.
- Exact fix: require an operator (or owner hours) and book the sampling hours
  unconditionally, or create a sampling work order that must be activated, as
  other field operations do.
- Positive regression: `soil_test` without an operator is refused with a
  specific code and enabling tool.
- Negative regression: a bound, rested worker is charged the computed hours and
  `OPERATOR_EXHAUSTED` still blocks an over-cap worker
  (`field-work.ts:1190-1215`).

---

## F4 (Low) - Soil-test cash update bypasses the ledger balance

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/field-work.ts:1242-1256` (ledger post)
  versus `:1284` (`cashCents: state.finance.cashCents - test.costCents`).
- Why it matters: the handler posts a balanced ledger entry, then sets cash from
  the previous cash field minus the fee instead of `accountBalanceCents(ledger, 'cash')`.
  Any pre-existing cash/ledger divergence silently drifts.
- Exact fix: use `accountBalanceCents(ledger, 'cash')`.
- Positive regression: after `soil_test`, `finance.cashCents` equals the ledger
  cash balance.
- Negative regression: an insufficient-funds request leaves cash and ledger
  untouched (`:1231-1240`).

---

## F5 (Low) - Seam documentation cites `yieldPotential` as the nutrient-quality consumer

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/yield.ts:16-25` versus `:28-33`;
  `src/farmbench/engine/crop-nutrients.ts:300-314`.
- Why it matters: `yieldPotential` takes catalog/soil/fitness/seed/population and
  no quality input; the quality path is `applyCropNutrientUptake` ->
  `nutrientQuality` -> `dailyQualityProduct` -> `biologicalYield`. The prompt's
  verification target names the wrong symbol, which could send a reader to the
  wrong function.
- Exact fix: cite `yield.ts#biologicalYield` and
  `crop-nutrients.ts#applyCropNutrientUptake` in the seam documentation.
- Positive regression: a doc/link check resolves the quality claim to
  `biologicalYield`.
- Negative regression: `yieldPotential`'s signature stays quality-free.

---

## F6 (Low) - `soil_test` handler has a latent second credit mutation without the one-shot marker

- Evidence: **source-verified** (latent; unreachable today).
- Location: `src/farmbench/tools/registry/field-work.ts:1263-1312`
  (mutation at `:1306-1310`, raw record persisted at `:1312`).
- Why it matters: when the result is already available the handler applies
  `creditedKgHa` to the field soil but persists the record without
  `nitrateCreditSettlement`; Night settlement would then apply the credit again.
  Today `soilTestResultAvailable` is false on the filing tick because the
  turnaround floor is one business day (`soil-test.ts:318-323`), so the branch is
  dead - but it is a second mutation site that must close with F1.
- Exact fix: delete the immediate application and let Night settlement own the
  single credit, or stamp `nitrateCreditSettlement` when applying here.
- Positive regression: after `soil_test`, `field.soil.nitrateNitrogenKgHa` is
  unchanged until Night settlement runs, then changes exactly once.
- Negative regression: a replay of the same test id settles nothing extra.

---

## Summary

| id | severity | disposition |
|---|---|---|
| F1 | Medium | narrowed: capped top-up remains a double use of the measurement |
| F2 | Medium | confirmed: three consumers, two freshness treatments |
| F3 | Medium | confirmed: sampling labour optional |
| F4 | Low | confirmed: cash bypasses ledger |
| F5 | Low | confirmed: documentation drift |
| F6 | Low | confirmed latent: immediate-credit branch lacks the marker |

All findings are source-verified; none is runtime-probed. No source, test,
catalog, configuration or `lat.md/` file was modified.
