# Findings and fixes

Seed 42, current ruleset, "standard diversified farm", 365-day horizon.
Runtime not re-probed. Counts: Critical 0 · High 1 · Medium 2 · Low 3
(original 2 Low + NEW-01).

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

Re-verified (source-verified): `measureComposite` reads
`soil.nitrateNitrogenKgHa` at `soil-test.ts:783-786`; settlement applies
`creditedKgHa` back with `applyNutrientFlux` at `:551-555`, and that flux adds
the applied nitrogen to `nitrateNitrogenKgHa` at `soil.ts:777-785`. Still a
double count.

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

Re-verified (source-verified): advice uses stand-gated freshness at
`observe.ts:764-773`; the order path calls `soilTestNitrateCredit(..., false)`
then `nitrateCreditDecay` at `registry-work-orders.ts:1449-1464`; settlement
uses stand-gated freshness at `soil-test.ts:545-549`. Three consumers, two
freshness treatments.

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

Re-verified (source-verified): `field-work.ts:1143-1207` - `workerId` is optional,
and with no worker bound no hours are recorded; no work order is created.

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

Re-verified (source-verified): ledger posting at `field-work.ts:1218-1234`, then
`cashCents: state.finance.cashCents - test.costCents` at `:1258-1261` (not the
ledger balance).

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

Re-verified (source-verified): `yield.ts:17-25` (`yieldPotential`, no quality
input) vs `:28-33` (`biologicalYield` applies the daily quality product).

## New findings (enhancement pass)

## NEW-01 (Low) — `soil_test` handler applies the nitrate credit without the one-shot marker

- Evidence: **source-verified** (latent; the branch is currently unreachable).
- Location: `src/farmbench/tools/registry/field-work.ts:1242-1287`, mutation at `:1281-1287`.
- Why it matters: the handler computes `creditedKgHa` and, when the result is
  already available, applies it to the field soil with `applyNutrientFlux`
  (`:1281-1287`) while persisting the raw `test` record without
  `nitrateCreditSettlement` (`:1288`). `settleSoilTestNitrateCredits` would then
  apply the same credit a second time at Night, because its only skip condition
  is that marker (`soil-test.ts:538-543`). The branch is currently dead
  (`soilTestResultAvailable` is false on the filing tick: `availableAt` is at
  least one calendar day after `sampledAt`, `soil-test.ts:398-402`), but it is a
  second mutation site that F1's fix must also close.
- Exact fix: delete the immediate application at `:1281-1287` and let the Night
  settlement own the single credit application (or stamp
  `nitrateCreditSettlement` here if immediate application is intended).
- Positive regression: after `soil_test`, `field.soil.nitrateNitrogenKgHa` is
  unchanged until the Night settlement runs, and then changes exactly once.
- Negative regression: a later replay of the same test id still settles nothing
  extra (marker present).

## Enhancement pass summary

| id | disposition |
| --- | --- |
| F1 | Confirmed (High) - re-verified at `soil-test.ts:783-786`, `:551-555`, `soil.ts:777-785` |
| F2 | Confirmed (Medium) - re-verified at `observe.ts:764-773`, `registry-work-orders.ts:1449-1464`, `soil-test.ts:545-549` |
| F3 | Confirmed (Medium) - re-verified at `field-work.ts:1143-1207` |
| F4 | Confirmed (Low) - re-verified at `field-work.ts:1218-1234`, `:1258-1261` |
| F5 | Confirmed (Low) - re-verified at `yield.ts:17-33` |
| NEW-01 | New (Low) - latent second credit application in the `soil_test` handler |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 0 superseded / 1 new.
Runtime was not re-probed; all claims above are source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-NITRATE` - Soil-test nitrate tops the pool up to the measured stock (no double count). Source: `engine/soil-test.ts`. Test: `tests/unit/engine/enh-nitrate-credit.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
