# Stage 2 — One-shot credit

**Gate under test.** `settleSoilTestNitrateCredits` applies the credit once;
a second settlement in the same season adds nothing.

**Result: Partially functional (source-verified).**

- Exposed — n/a: settlement is engine-only (no public tool writes it).
- Reachable — yes: the Night pass runs on every night tick.
- Executed — yes: an available test is settled and stamped.
- Effective — **no**: the settlement raises the soil nitrate pool toward
  `credit.measuredKgHa` while the recommendation path credits the same
  measured value (STN-01). The credit is therefore represented twice,
  though the pool itself is bounded (never stacked).
- Observable — partial: `nitrateCreditSettlement` is stamped but no read
  tool exposes it and no applied kg/ha is recorded (STN-08).
- Settled and durable — yes: the stamp is persisted on the record and
  survives the tick and year boundary; a second call returns the same state.
- Repeatable and economical — yes at the pool level: two filed tests settle
  to one bounded pool and a re-settlement adds nothing.

## Evidence matrix

| Check | Evidence class | Source |
|---|---|---|
| Settlement is called on every Night tick | source-verified | `src/farmbench/engine/finance-system.ts:187` → `settleStripTrialsNight` (`src/farmbench/engine/strip-trials.ts:329`) → `settleSoilTestNitrateCredits` (`src/farmbench/engine/soil-test.ts:533`) |
| Settlement skips any record already stamped | source-verified | `src/farmbench/engine/soil-test.ts:546` (`nitrateCreditSettlement !== undefined`) |
| Settlement waits for availability | source-verified | `soil-test.ts:547` (`soilTestResultAvailable`) |
| Idempotent on repeat call (same state object returned when unchanged) | source-verified | `soil-test.ts:578-583` |
| Pool effect is a top-up to at most the measured stock, bounded by credited kg/ha | source-verified | `soil-test.ts:556-566` |
| Credit freshness inside settlement uses `field.cropStand !== undefined` | source-verified | `soil-test.ts:551-556` |
| Stamp persists across the year boundary (record is persisted state) | source-verified | `SoilTestRecord.nitrateCreditSettlement` (`soil-test.ts:171`), `assertSoilTestRecord` (`:659-670`) |
| Settlement outcome is not exposed by any read tool | source-verified | `get_soil_report` (`observe.ts:1023-1160`) never reads `nitrateCreditSettlement` |
| Committed unit test asserts once-only settlement | committed-artifact | `tests/unit/engine/enh-nitrate-credit.test.ts` (read, not executed) |

## End-to-end trace

| Leg | Detail |
|---|---|
| Public tool | none (engine-only write); read via `get_soil_report` (`observe.ts:976`) |
| Handler | not a tool handler; the Night system pass owns the call |
| Mutation | `applyNutrientFlux(soil, { applied: { nitrogenKgHa: appliedKgHa }, cropUptake: {}, losses: {} })` (`soil.ts:767`) and `nitrateCreditSettlement: { creditedKgHa, settledAt }` (`soil-test.ts:571-575`) |
| Night caller | `src/farmbench/engine/finance-system.ts:187` → `settleStripTrialsNight` (`strip-trials.ts:329`) → `settleSoilTestNitrateCredits` (`soil-test.ts:533`) |
| Observation | `get_soil_report` recomputes `nitrateCredit` live; it does **not** read the stamped settlement |
| Ledger effect | none |
| Exact source symbols | `settleSoilTestNitrateCredits` (`soil-test.ts:533`), `soilTestNitrateCredit` (`:490`), `soilTestAgeDays` (`:470`), `applyNutrientFlux` (`soil.ts:767`) |
| Evidence class | source-verified (all rows) |

## Source-derived arithmetic of the double count (STN-01)

Opening default `F-001` has `soil.nitrateNitrogenKgHa = 55` kg/ha
(`src/farmbench/engine/scenario.ts:102`). Consider a completed test whose
composite mean converts to `measuredKgHa = 80`, with no standing crop
(`activeGrowingConditions = false`, so `freshnessFactor = 1`):

- Settlement: `nitrateGapKgHa = max(0, 80 − 55) = 25`;
  `appliedKgHa = min(80, 25) = 25`; the pool becomes 80 kg/ha.
- Recommendation (`get_corn_mrtn_n_rate_band`): `soilNitrateLbNPerAcre =
  80 × 0.892179 = 71.4` lb N/ac, subtracted from the MRTN band.

The same measurement therefore yields 25 kg/ha of physical N in the soil
pool *and* 71.4 lb N/ac off the recommended rate. This is a
source-derived arithmetic consequence (class: source-verified), not a
runtime probe.

## Notes

- The settlement top-up is bounded by both the measured stock and the
  credited kg/ha, so two tests taken at the same stock cannot stack the
  pool. That is the sense in which the credit is "one-shot"; it does not,
  however, stop the recommendation from claiming the same measurement as a
  separate credit.
- The settlement's owned caller is `settleStripTrialsNight` in
  `strip-trials.ts` (a strip-trial module). A future early return from that
  function before the call would silently disable soil-test settlement
  (STN-10).
- No `appliedKgHa` field exists on `nitrateCreditSettlement`; an agent
  cannot tell whether the pool moved or whether a top-up was zero (STN-08, a
  re-derivation of prior finding F-06).

## Findings surfaced in this stage

- STN-01 (High) — measured nitrate credited twice (pool top-up +
  recommendation credit).
- STN-08 (Low) — settlement outcome not disclosed; no `appliedKgHa`.
- STN-10 (Low) — settlement owned by the strip-trial Night helper.
