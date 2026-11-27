# Stage 1: Orientation — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

Discovery of target pest guilds, field pest pressure, active releases, remaining persistence and the next enabling tool from public reads rather than hidden constants.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_field_status` and `get_observation` (`*`), `manage_greenhouse action=status` (`M/A/E`) are registered | source-verified |
| Provider schema / fallback / aliases | Read-only field/observation keys; no beneficial-specific schema | source-verified |
| Dispatcher validation | Read-only | source-verified |
| Handler | `get_field_status` publishes crop/pest quality but no beneficial list; `manage_greenhouse status` publishes `beneficialReleases` count only | source-verified |
| Engine mutation | None | source-verified |
| Scheduler / Night caller | `createAgronomySystem` consumes `fieldPestSuppression` from persisted releases | source-verified |
| Persisted state / invariants | `field.beneficials` holds dated `BeneficialRelease` records; greenhouse counter holds a number | source-verified |
| Observation / alert | `buildObservation` has no beneficial-specific block; `BENEFICIAL_PROFILES` is not exposed (M-61-2) | source-verified |
| Ledger / NAV / scoring | No settlement effect from reads | source-verified |

## Positive path

An agent can see that a field has a crop stand and can request greenhouse status; it cannot see which beneficials are active or when they expire.

## Negative / guard path

No published read names the target guilds, remaining persistence or the enabling `release_beneficials`/`manage_greenhouse` action, so discovery depends on hidden constants or prompt prose (M-61-2).

## Exact source citations

- src/farmbench/tools/registry/observability.ts#get_field_status
- src/farmbench/tools/registry/observe.ts#get_observation
- src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse
- src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES
- src/farmbench/engine/observe.ts#buildObservation

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-61-2 (Medium)** — beneficial state and profiles are not discoverable from public reads.
