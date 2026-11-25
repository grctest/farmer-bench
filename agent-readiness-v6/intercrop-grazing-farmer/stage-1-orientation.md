# Stage 1: Orientation — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified)

## Scope

`get_intercrop_status` (`*`), `get_field_status` (`*`) and `get_herd_status` (`*`): companion identity/age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves and field nutrients; alerts should name `plant_intercrop`, `graze_cover_crop` or `terminate_intercrop`.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `get_intercrop_status` in `intercroppingToolEntries` (`*`, read-only); `get_field_status` in `observabilityToolEntries` (`*`); `get_herd_status` in `foundationToolEntries` (`*`) | source-verified |
| Provider schema / fallback / aliases | Read-only field keys; `get_intercrop_status` has no per-tool fallback (common keys only) | source-verified |
| Dispatcher validation | Read-only; unknown field id typed rejection for field-status reads | source-verified |
| Handler | `get_intercrop_status` maps fields with `field.intercrop`, computing year-aware age/rest, `terminationEligible`, `qualityFactor` and alert count | source-verified |
| Engine mutation | None | source-verified |
| Scheduler / Night caller | Read-only; herd status reads persisted Night herd state | source-verified |
| Persisted state / invariants | `field.intercrop`, `field.forageKgHa`, `coverGrazingPaddock`, herd reserves persist | source-verified |
| Observation / alert | `intercropAlerts` emits one low-severity "still standing" notice per unterminated companion with no enabling tool (M-60-1) | source-verified |
| Ledger / NAV / scoring | No settlement effect from reads | source-verified |

## Positive path

An agent reads standing companion identity, forage, rest days, parasite load, N credit and termination eligibility, plus herd feed reserves, before deciding to graze or terminate.

## Negative / guard path

`get_intercrop_status` lists only fields that have a companion seam; a field with no companion is silent, and alerts never name the next tool (M-60-1).

## Exact source citations

- src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries#get_intercrop_status
- src/farmbench/tools/registry/observability.ts#get_field_status
- src/farmbench/tools/registry/foundation.ts#get_herd_status
- src/farmbench/engine/intercropping.ts#intercropAlerts#coverTerminationReady#intercropFactor

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **M-60-1 (Medium)** — alerts omit enabling tools.
