# Stage 5 - Early threats

Goal: trace `createAgronomySystem`, `frostKillFactor`, `crustingEmergenceLossFraction` into stand loss; use `get_replant_advice` and `get_field_status` before `plant_field replant:true`; verify failed-stand gating, remaining-GDD feasibility, zone behavior and `terminate_crop`/replant recovery.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Agronomy tick | `src/farmbench/engine/agronomy.ts#createAgronomySystem` runs per tick, zone stands included (`advanceAllZones`) | source-verified |
| Frost kill | `src/farmbench/engine/timing-curves.ts#frostKillFactor` through the shared kill gates (`src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates`) | source-verified |
| Crusting | `#crustingEmergenceLossFraction` receives the real field texture from its live caller (SP-03 resolved); the old loam-hardcoded wrapper is explicitly deprecated (`timing-curves.ts:230-244`) | source-verified |
| Replant trigger | `#replantTriggered` keyed to a minimum surviving population | source-verified |
| Replant advice | `get_replant_advice` (`src/farmbench/tools/registry/observability.ts:2744`) uses the same remaining-season GDD path (`remainingSeasonGddForDay`) as advice and rescue economics | source-verified |
| Replant order | `plant_field replant:true` accepted only for a failed stand or flagged replant recommendation (`crop-completion.ts:762-780`); the stand is replaced only on that condition | source-verified |
| Failed-stand gate | `replanting = effectData.replant === true && (stand.stage === 'failed' || replantRecommended)`; otherwise `TypeError` at settlement (`crop-completion.ts:762-780`) | source-verified |
| Zone behavior | per-zone stands advance through `src/farmbench/engine/crop-zones.ts#advanceZoneTick` with the same kill gates as whole-field stands | source-verified |
| Recovery path | `terminate_crop`/`terminate_cover_crop` work orders clear a stand; a failed stand remains identifiable and replantable (`spatial-realism.md#Field zones`) | source-verified |
| Event/stand loss notice | agronomy writes stand failure and replant signals into field state consumed by `observe-alerts.ts` | source-verified |

## Trace

Agronomy tick -> weather/frost/crusting -> kill gates -> stand stage `failed` or `replantRecommended` -> field status + replant advice -> `plant_field replant:true` -> new stand on the same field. Recovery is explicit, not automatic.

## Verdict

Functional (source-verified).
