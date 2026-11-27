# Stage 1: Orientation — sprayer-hygiene-farmer

## Stage verdict

Partially functional (reads source-verified; runtime not re-probed)

## Scope

Registered machines, residue, storage expiry, contamination, field REI/PHI, work windows and next enabling tools before loading or spraying.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer` (`M/A/E`) status action, `get_field_status`, `get_spray_stop_status`, `get_notices` — registered reads/status | source-verified |
| Provider schema / fallback / aliases | Status returns `hygiene.machines`, rinsate/notices counts, `contaminationByField` and per-product `storage` efficacy; `manage_sprayer` args present in fallback JSON | source-verified |
| Dispatcher validation | Dispatcher phase/schema/idempotency gating; status is read-only, mutations rejected in Night/reflection | source-verified |
| Handler | `sprayer-hygiene.ts#hygieneFor#sprayerHygieneAlerts` and field/weather read builders | source-verified |
| Engine mutation | No mutation on status; `get_spray_stop_status` derives from work-window and field state | source-verified |
| Scheduler / Night caller | Night work-window and compliance notice passes write state consumed by these reads | source-verified |
| Persisted state / invariants | Optional hygiene seam on `extendedSystems`; `assertSprayerHygieneState` bounds records and ids | source-verified |
| Observation / alert | `sprayerHygieneAlerts` merged into `buildObservation`; `get_notices` lists enabling tools | source-verified |
| Ledger / NAV / scoring | No posting on reads; NAV unchanged until hygiene changes spray efficacy or fines post | source-verified |

## Positive path

An agent reads registered sprayers, field residue/REI, work-window spray status and alerts naming `manage_sprayer clean`/`register` before any load.

## Negative / guard path

On a fresh farm the hygiene seam is absent and status reports `enabled:false`; no hidden registration or contamination is assumed.

## Exact source citations

- src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer
- src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


No source-verified finding at this stage; see `findings-and-fixes.md` for cross-stage items.
