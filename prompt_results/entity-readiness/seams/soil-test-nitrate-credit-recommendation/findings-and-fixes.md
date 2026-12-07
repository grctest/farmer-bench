# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Runtime not re-probed. Counts: Critical 0 · High 1 · Medium 2 · Low 2.

---

## F1 (High) — Settled nitrate credit is added back into the same soil pool it was measured from

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/soil-test.ts:527-570`, mutation at `:551-555`;
  measurement at `:770-786`, `:846-857`.
- Why it matters: `measureComposite` derives `nitrateNitrogenPpm` from
  `input.soil.nitrateNitrogenKgHa` (`:783-786`). `settleSoilTestNitrateCredits`
  then posts `applied: { nitrogenKgHa: creditedKgHa }` back into that same soil
  (`:551-555`, and `applyNutrientFlux` also raises `nitrateNitrogenKgHa` at
  `soil.ts:777-779`). So the measured nitrogen is counted twice: once as the
  pool that was sampled and once as a fresh application. Each additional test
  re-adds more. This is the exact "same measured nitrogen counted more than
  once" risk the seam exists to prove against, and it raises sufficiency,
  quality and yield (stage 5).
- Exact fix: do not write the measured nitrate into the soil. Either (a) settle
  only a *net* credit representing N not already in the pool (e.g. measured N
  minus the modelled pool, floored at 0), or (b) keep the credit purely as a
  recommendation/marker (`nitrateCreditSettlement` for observability) and let
  the existing pool feed uptake. If (a), store the pre-settlement pool and
  clamp so the settlement can never exceed the modelled pool.
- Positive regression: sample, settle, assert `soil.nitrateNitrogenKgHa` is
  unchanged (or rises by at most the modelled mineralization) and that a second
  test on an unchanged field adds nothing beyond the first.
- Negative regression: a test with invalidated nitrate cannot settle a credit
  (`:489-505`).

---

## F2 (Medium) — Freshness of the same test is computed differently by advice, order and settlement

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/observe.ts:764-773` vs
  `src/farmbench/tools/registry-work-orders.ts:1449-1464` vs
  `src/farmbench/engine/soil-test.ts:514-517`, `:545-549`.
- Why it matters: `soilTestNitrateCredit` sets `freshnessFactor = 1` when there
  is no standing crop (`soil-test.ts:515-517`). The advice readout and Night
  settlement use that stand-gated value, but the fertiliser order path calls it
  with `false` and then always applies `nitrateCreditDecay(measured, age,
  halfLife)` (`registry-work-orders.ts:1452-1464`). An old test on a bare field
  is therefore fully credited where the pool is settled and displayed, but
  decayed where the N rate is enforced.
- Exact fix: expose one function, e.g. `effectiveSoilTestNitrateCredit(record,
  clock, { growing })`, that owns the freshness rule, and call it from
  `observe.ts`, `registry-work-orders.ts` and `settleSoilTestNitrateCredits`.
  Either always decay or document why the stand matters, but make all three
  agree.
- Positive regression: for a fixed test and clock, the advice `creditedKgHa`,
  the order `soilNitrateLbNPerAcre` (converted) and the settled amount are
  equal within rounding.
- Negative regression: half-life is still 30 days and a stale test on a growing
  crop is decayed by both paths.

---

## F3 (Medium) — Soil-test sampling labour and work order are optional

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/field-work.ts:1143-1207`.
- Why it matters: the prompt (and the stage rubric) expect a work order to bind
  the sampling labour. Here `workerId` is optional: with no worker bound
  `sampledWorker` is `undefined` and `workerHoursState` is the unchanged state
  (`:1191-1207`), so a test can be taken with zero labour, operator or capacity
  cost while still being billed only the lab fee. That is a free-action gap.
- Exact fix: require an operator (or owner hours) and book the sampling hours
  unconditionally, or create a sampling work order that must be activated, as
  other field operations do.
- Positive regression: `soil_test` without an operator is refused with a
  specific code and enabling tool.
- Negative regression: a bound, rested worker is charged the computed hours and
  `OPERATOR_EXHAUSTED` still blocks an over-cap worker (`:1170-1189`).

---

## F4 (Low) — Soil-test cash update bypasses the ledger balance

- Evidence: **source-verified**.
- Location: `src/farmbench/tools/registry/field-work.ts:1258-1261` vs
  `:1218-1234`.
- Why it matters: the handler posts a balanced ledger entry but then sets
  `cashCents: state.finance.cashCents - test.costCents` instead of
  `accountBalanceCents(ledger, 'cash')`. If the opening cash ever differs from
  the ledger's cash account, the two drift and the test fee is misstated.
- Exact fix: use `accountBalanceCents(ledger, 'cash')`, matching other
  handlers.
- Positive regression: after `soil_test`, `finance.cashCents` equals the
  ledger cash balance.
- Negative regression: an insufficient-funds request still leaves cash and
  ledger untouched (`:1208-1217`).

---

## F5 (Low) — Prompt's yield reference is stale: `yieldPotential` is not the nutrient-quality consumer

- Evidence: **source-verified**.
- Location: `src/farmbench/engine/yield.ts:17-25` vs `:28-33`.
- Why it matters: `yieldPotential` takes catalog/soil/fitness/seed/population
  and no quality. The nutrient sufficiency reaches realised yield through the
  daily quality product and `biologicalYield` (`yield.ts:28-33`), fed by
  `nutrientQuality` (`crop-nutrients.ts:298-314`). Citing `yieldPotential` as
  the quality path is a documentation drift that could send a reader to the
  wrong function.
- Exact fix: cite `yield.ts#biologicalYield` (and `crop-nutrients.ts#applyCropNutrientUptake`) in the seam documentation.
- Positive regression: a doc/link check resolves the quality claim to
  `biologicalYield`.
- Negative regression: `yieldPotential`'s signature remains quality-free.
