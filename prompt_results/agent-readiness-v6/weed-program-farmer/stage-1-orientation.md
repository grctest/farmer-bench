# Stage 1: Orientation — weed-program farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Seedbank, carryover, spray history, resistance, stage and scouting precision visible before another pass.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status`, `scout_field`, `scout_field_visit focus=weed`, `get_scouting_history` — phase `'*'` reads/tools | source-verified |
| Provider schema / fallback | `focus`, `zoneId`, `tool`, `attachmentId` keys registered | source-verified |
| Dispatcher validation | Unknown field/zone rejected; bare ground → `NO_CROP` | source-verified |
| Handler | `field-work.ts#scout_field` builds `pestPressureComponents` and `fieldPestQuality`; weed focus uses `weedStageFromSeedbank` | source-verified |
| Engine mutation | Scouting appends bounded `field.scoutingHistory` | source-verified |
| Scheduler / Night caller | Night agronomy pass writes seedbank/carryover consumed by status | source-verified |
| Persisted state / invariants | `weedSeedbank`, `herbicideCarryover`, `fieldMoaResistance` persisted and invariant-checked | source-verified |
| Observation / alert | `buildObservation` publishes weed pressure and enabling tools | source-verified |
| Ledger / NAV / scoring | No posting on scouting reads | source-verified |

## Positive path

`scout_field` and `scout_field_visit focus=weed` expose seedbank, carryover, stage and resistance with bounded history.

## Negative / guard path

A field with no stand returns `NO_CROP`; history is capped so reads stay bounded.

## Exact source citations

- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`
- `src/farmbench/tools/registry/field-work.ts#scout_field`
- `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `#decayHerbicideCarryover`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

No source-verified defect at this stage.
