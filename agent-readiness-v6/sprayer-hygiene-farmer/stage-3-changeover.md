# Stage 3: Changeover — sprayer-hygiene-farmer

## Stage verdict

Partially functional (gate and override real; over-broad cleanout — source-verified)

## Scope

`manage_sprayer action=clean` and `spray_field`: incompatible residue detection, fixed cleanout cost, cash gate, residue clearing, `UNCLEANED_CHANGEOVER`, explicit `uncleanOverride`, retry and failed-booking safety.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer` clean and `spray_field` (`field_work`, M/A/E) — single entries; `uncleanOverride` present in `spray_field` fallback keys | source-verified |
| Provider schema / fallback / aliases | Handlers read `machineId`, `productId`, `uncleanOverride`; snake aliases mirrored at dispatch | source-verified |
| Dispatcher validation | Dispatcher phase/schema/idempotency; clean with insufficient cash returns `INSUFFICIENT_FUNDS` before any state change | source-verified |
| Handler | `createSprayWorkOrder` calls `changeoverReason` and refuses `UNCLEANED_CHANGEOVER` unless override is explicit | source-verified |
| Engine mutation | `cleanSprayer` clears residue, stamps cleanout day and posts `crop_protection`/`cash` once; `recordContamination` writes a capped field debit on override | source-verified |
| Scheduler / Night caller | `applySprayWorkOrder` at completion consumes stock and applies `sprayEfficacyMultiplier`; scheduler activates bound orders | source-verified |
| Persisted state / invariants | Hygiene seam bounded; contamination debit capped by `CONTAMINATION_EFFICACY_CAP=0.2` | source-verified |
| Observation / alert | `sprayerHygieneAlerts` reports carried residue; work-order result names `manage_sprayer clean` as enabling tool | source-verified |
| Ledger / NAV / scoring | Cleanout posts once; contamination debit lowers realized spray value and therefore yield/lot value in `computeNav` | source-verified |

## Positive path

Spraying an incompatible product after a residue load is refused until `manage_sprayer clean` succeeds; with an explicit `uncleanOverride` the spray proceeds and a capped contamination debit can be rolled.

## Negative / guard path

Insufficient cash blocks cleanout with no state change; a failed spray booking leaves residue and inventory untouched; cleaning currently clears all fields' contamination (M-36-4).

## Exact source citations

- src/farmbench/engine/sprayer-hygiene.ts#changeoverReason#cleanSprayer#recordContamination
- src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder
- src/farmbench/engine/crop-operations.ts#applySprayWorkOrder

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-36-4 (Medium)** — Cleanout wipes contamination for every field.
