# Stage 4 — Information output

## Question

Does `scoutingObservation` produce a result the agent can act on rather than a notice, and does that result reach a real spray/fertilize/plant decision on the live path?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Scouting` names `scoutingTruth` (reveals findings), `scoutingObservation` (shapes the report) and `createScoutingRecord` (stores it). `lat.md/information-programs.md#Sensors and subscriptions` says sensors/subscriptions "reduce noise on scouting" but "never reveal hidden truth." `lat.md/tool-catalog.md#Field and animals` covers the spray work-order path; `lat.md/tool-domains.md#Work-order tools` says `createSprayWorkOrder` enforces label checks.

## What works

- `scoutingObservation` (`src/farmbench/engine/scouting.ts:169-228`) is a real computation, not a notice: it returns `{focus, values, precision, errorBand}` with typed per-focus error profiles and bounded noise.
- The paid `scout_field_visit` returns the full record plus `sensorMultiplier: 0.72` and `subscriptionMultiplier: 0.65`; the combined noise multiplier is 0.468 (`max(0.15, 0.72×0.65)`). The `--seed 1` observation carries `values: {weeds:0.088, insects:0.087, disease:0.065}`, `precision: 0.743` and non-zero `errorBand` — genuinely more precise than the unmodified baseline.
- The result is stored twice: as a rich record in `info.scoutingHistory` and as a bounded field observation via `toScoutingObservationState` (`src/farmbench/tools/registry/info-records.ts:69-80`). `get_scouting_history` and `get_value_of_information` return it.

## What is broken or missing for an AI agent

- **The paid observation never reaches a decision.** Live callers of `scoutingObservation` are only `createScoutingRecord` (`scouting.ts:251`) ← `scout_field_visit` (`info-economy.ts:591`) ← dispatcher. The field-state copy written by `toScoutingObservationState` has keys `id/yearIndex/day/pressure/uncertainty/source` and **no `treatment`** (`--seed 1` probe `gate-contrast.json#paidVisitOnly.historyKeys`). The real spray gate, `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:94-136`), reads only `entry.treatment.treat`; a paid visit therefore cannot block or permit a spray.
- **The field copy discards the useful payload.** `scoutingPressure` (`info-records.ts:52-66`) collapses `{weeds, insects, disease, ph, nitrate…, precision, errorBand, focus}` to one number (`pressure`), and `uncertainty` is a fixed `noiseMultiplier * 0.25`. `focus` and the per-key error bands are dropped, so the precision the agent paid for cannot be evaluated downstream.
- **The only decision-carrying scouting entry comes from the free tool.** `scout_field` (`field-work.ts:441-671`) writes `treatment: {treat, economicThreshold, currentPressure, profileId}` into the same seam, which `sprayThresholdBlock` consumes. The `--seed 1` day-146 contrast: paid visit → spray code `INSUFFICIENT_INVENTORY` (gate passed, no `treatment` to stop it); free scout → `BELOW_ACTION_THRESHOLD` with `treatment:false`.
- **The free tool's treatment is not derived from the paid fidelity either.** `pestEpidemiologyAdvice` (`field-work.ts:1393-1455`) computes `pressure = 1 - input.quality`, where `quality` is hidden `fieldPestQuality` (`field-work.ts:496-513`), not the noisy `observed` values. This is the root of stage 6's zero-flip result.

## Fix

1. Give `toScoutingObservationState` a decision field: compute `treatment` from `record.observation.values` using the same `pestEpidemiologyAdvice` economics, and carry `focus`, `precision` and the per-key `errorBand` through `ScoutingObservationState` (`src/farmbench/engine/state/field-state.ts#ScoutingObservationState:322`).
2. Change `sprayThresholdBlock` to consume `pressure`/`uncertainty`/`focus` as a fallback when `treatment` is absent, so any scouting record — paid or free — can gate a spray.
3. Replace `input.quality` in `pestEpidemiologyAdvice` with the observed, noise-adjusted pest pressure, so buying fidelity can actually move the `treat` decision; keep hidden truth only for the engine's own `fieldPestQuality` damage calculation.

## Evidence citations

`src/farmbench/engine/scouting.ts#scoutingObservation:169-228`, `#createScoutingRecord:231-253`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:519-628`; `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:69-80`, `#scoutingPressure:52-66`; `src/farmbench/tools/registry/field-work.ts#sprayThresholdBlock:94-136`, `#scout_field:441-671`, `#pestEpidemiologyAdvice:1393-1455`; `--seed 1` probes `evidence/gate-contrast.json`, `evidence/ab-season.json#paid.purchases.scoutVisit`.
