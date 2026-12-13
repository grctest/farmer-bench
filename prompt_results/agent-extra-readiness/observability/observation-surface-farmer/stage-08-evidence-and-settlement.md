# Stage 8 - Evidence and settlement

## Contract

The lens asks whether a fixed-seed 365-day year produces observable evidence
that every actionable slice appears, or whether the mechanic is cosmetic. The
projection contract is `lat.md/tools.md#Observations` plus the A19 rule that
advisory/forecast ids never enter settlement inputs.

## What works (source-verified)

- `buildObservation` publishes its own settlement bookkeeping
  (`src/farmbench/engine/observe.ts`, lines 3978-3991):
  `settlementBasis.persistedIds` is exactly the published deadline ids,
  `projectionIds` enumerates field/herd/weed/compaction/forecast projections,
  and the builder **throws** if a projection id collides with a persisted id
  (lines 3626-3633). `forecastIds` is populated from the weather band/outlook,
  market report and v6 forecast (lines 3556-3578).
- Forecast-typed values are asserted non-settlement via
  `assertForecastNotSettlementInput` (lines 3579-3589), and every projected
  slice carries `basis`/`settlementInput` labels (e.g. `info` at 3488-3498,
  `marketReport` at 3562-3574).
- Source-level coverage is broad: 113 test files under `tests/unit` import or
  call `buildObservation`, including the basis walker
  `tests/unit/engine/enh-wave-a-basis-bearing.test.ts` ("every
  forecast/projection-shaped number sits under an advisory label", line 218)
  and the v6 schema test. These are evidence that the slice shapes are
  exercised, not that a full 365-day seeded season surfaces every slice.

## What is broken or missing

- **Coverage gap for `pendingInputs`:** no test file under `tests/` references
  `pendingInputs` (content search over the test tree returns nothing), so the
  paid-but-undelivered slice has no unit or integration evidence at all.
- **Seeded evidence is absent from the main prompt path.** The observation
  completeness tests call `buildObservation(state, { navCents: 0 })` without a
  seed (e.g. `tests/unit/observation-completeness.test.ts`), so the seeded
  weather/alert branches that degrade in the provider loop (F-01) are not
  covered there.
- A full fixed-seed 365-day walk (every actionable slice appears, settlement
  ids stay disjoint) was **not re-probed**: the batch rules forbid running the
  app, dispatcher probes or the test suite. The source shows the assertions
  that would fail closed, but no runtime receipt is claimed here.

## Evidence

| Claim | Source |
| --- | --- |
| Settlement basis + disjointness throw | `observe.ts:3626-3633,3978-3991` |
| Forecast non-settlement asserts | `observe.ts:3579-3589`; `engine/weather.ts#assertForecastNotSettlementInput` |
| Basis walker test | `tests/unit/engine/enh-wave-a-basis-bearing.test.ts:218` |
| No pendingInputs test | content search over `tests/` |
| Unseeded completeness tests | `tests/unit/observation-completeness.test.ts` |

Runtime evidence: **not re-probed**; see `verification.md`.
