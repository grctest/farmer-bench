# Stage 3 — Timed AI

## Stage verdict

Partially functional. Night resolution runs on the stored AI date with seeded `breeding.conception` draws, weather and efficacy, and sets `breeding.status='bred'` exactly once. The published genetics sync helpers are advisory with no live caller (source-verified; runtime not re-probed).

## Scope

Trace Night resolution on the recorded 7/10/14-day AI date, conception probability, weather, efficacy, seeded outcome and breeding-state mutation; do not assume next-night resolution.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | No direct tool; booked at `schedule_sync_protocol` (`src/farmbench/tools/registry/advanced-reproduction.ts:16-45`) and resolved at Night. | source-verified |
| Provider schema / fallback / aliases | `protocolId`/`herdId` fallbacks described in stage 2; no extra AI arguments are accepted. | source-verified |
| Dispatcher validation | `validateToolArgs` at booking only; Night pass is internal. | source-verified |
| Handler | `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (:197-269) skips `completed` protocols and any `now < aiDay`. | source-verified |
| Engine mutation | `#advanceReproductionNight` uses `weatherForRunDay` at the AI date, `src/farmbench/engine/livestock-ration.ts#conceptionProbability` (:415-444, `heatDetection='synchronized'`), `uniform` on `breeding.conception` with `rngPhaseCoordinate(aiYearIndex,'night','sync_ai',herd.id)`, and marks `completed:true, succeeded`; on success with an open herd sets `breeding={status:'bred',daysBred:0,species}`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` :553 calls it in both owner-only (:603) and hired-crew (:993) paths. | source-verified |
| Persisted state / invariants | `SyncProtocolRecord` mutation; `assertStateInvariants` via `src/farmbench/engine/state/invariants.ts#assertStateInvariants` and `invariants-extra.ts:455-478`. | source-verified |
| Observation | `get_advanced_reproduction_status` and `advancedReproductionAlerts` show pending/completed protocols. | source-verified |
| Ledger / NAV / scoring | No second posting at AI; fee already settled at booking; future head gain flows through `livestockNavValueCents`. | source-verified |

## Positive path

A protocol with `aiDay=11` stays pending on days 1-10; on Night 11 the seeded draw below `chance × efficacy` sets `succeeded`, completes the record once and opens a pregnancy in the same gestation path as `breed`.

## Negative / guard path

A draw above the threshold completes the protocol with `succeeded:false` and leaves breeding unchanged; a herd already `bred` is not overwritten (`stillOpen` guard); a rescheduled Night cannot re-complete a record (`completed` check).

## Citations

`src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (:197-269); `src/farmbench/engine/livestock-ration.ts#conceptionProbability` (:415-444); `src/farmbench/core/rng.ts#RNG_STREAMS` (:45) and `#uniform` (:97-105); `src/farmbench/engine/labor-system.ts:542-565,993`.

## Stage findings

- **AR-04 — Medium:** `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection` (:577) and `#syncProtocolConception` (:595) are called only from each other; no registry or Night path consumes them, so the advertised sire-selection/conception genetics seam is advisory.
