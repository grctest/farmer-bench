# Stage 3 — Acceptance — rotation-planner

## Stage verdict

Partially functional.

## Scope

Evaluate `rotationAcceptance` and `yearsSinceHistoryCrop` per field and zone, and prove which live planting/agronomy path consumes the result; distinguish advisory rejection reasons from an actual gate.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `plant_field` / zone plant tools M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | `zones`, `zoneId`, `cropId` admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `createPlantingWorkOrder` | Enforced | source-verified |
| Handler | `rotationAcceptance` `field-history.ts:74` called at `crop-zones.ts:966` | Real consumer | source-verified |
| Engine mutation | acceptance feeds zone planting quality path | Mutates | source-verified |
| Scheduler / Night caller | `createAgronomySystem` daily pass `agronomy.ts:582` | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants` | Guarded | source-verified |
| Observation | no acceptance field in observation | Missing | source-verified |
| Ledger / NAV / scoring | `refinedRotationQualityFactor` applied `agronomy.ts:1242` | Settled | source-verified |

## Positive path

`rotationAcceptance` now has a live caller in `crop-zones.ts:966` and `refinedRotationQualityFactor` is applied at `agronomy.ts:1242`, so a tight rotation affects daily quality on the zone path. `yearsSinceHistoryCrop` feeds `rotationAcceptance` (`field-history.ts:87`).

## Negative / guard path

`rotationAcceptance` returns `accepted: true` by design (`field-history.ts:110`), so it is advisory rather than a hard gate; no observation field exposes the reason before planting. History cannot be caller-forged because it is written only at harvest (`crop-completion.ts:1245`).

## Exact citations

- `src/farmbench/engine/field-history.ts#rotationAcceptance` (`:74`)
- `src/farmbench/engine/field-history.ts#yearsSinceHistoryCrop` (`:40`)
- `src/farmbench/engine/crop-zones.ts` (`:966`)
- `src/farmbench/engine/agronomy.ts` (`:1242`)
- `src/farmbench/engine/crop-completion.ts` (`:1245`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| R-06 | Low | `rotationAcceptance` is advisory (`accepted:true`); no observed reason before planting. |
