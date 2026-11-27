# Stage 1: Orientation — sprayer-hygiene farmer

## Stage verdict

Partially functional (all reads source-verified; runtime not re-probed).

## Scope

Registered machines, residue, storage expiry, field contamination and enabling tools visible before a load or spray.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer` status (`field_work`, `M/A/E`), `get_field_status`, `get_spray_stop_status`, `get_notices` (`tools/registry/sprayer-hygiene.ts:24-232`; field-work/observability groups) | source-verified |
| Provider schema / fallback / aliases | `input-schema-fallbacks.json#tools.manage_sprayer` = `action,machineId,machine_id,legal,fieldId,field_id,apiaryId,apiary_id,productId,product_id,quantityL,shelfLifeDays` | source-verified |
| Dispatcher validation | Read-only status mutation guard; phase `'M/A/E'`, validation via `runner/tool-validation.ts#validateToolArgs` and `tools/registry-types.ts#normalizeToolArgKeys` | source-verified |
| Handler | `tools/registry/sprayer-hygiene.ts#manage_sprayer` case `'status'` (lines 175-225) | source-verified |
| Engine mutation | None on status; `hygieneFor` (line 120) and `contaminationFactor` (line 293) are pure reads | source-verified |
| Scheduler / Night caller | `engine/machinery-system.ts:1614` calls `drainSprayerForLayUp` on the lay-up pass; status observes the result | source-verified |
| Persisted state / invariants | Optional `extendedSystems.sprayerHygiene`; `engine/state/invariants-extra.ts#assertSprayerHygieneState` (line 1485) bounds ids and records | source-verified |
| Observation / alert | `engine/sprayer-hygiene.ts#sprayerHygieneAlerts` (line 644) emits residue/expiry alerts; `get_notices` advertises enabling tools | source-verified |
| Ledger / NAV / scoring | No posting on reads | source-verified |

## Positive path

An agent calls `manage_sprayer action=status` and receives `enabled`, per-machine `residueProductId`, `lastCleanoutDay`, `contaminationByField`, `contaminationByMachine`, and per-product stored-expiry `efficacy` (lines 181-223), then reads field/weather work-window status before loading.

## Negative / guard path

With no hygiene seam the status returns `enabled:false` and empty maps; no hidden registration or contamination is inferred (lines 182, 187-213).

## Exact source citations

- `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`
- `src/farmbench/engine/sprayer-hygiene.ts#hygieneFor`, `#sprayerHygieneAlerts`, `#contaminationFactor`, `#storageEfficacyFactor`
- `src/farmbench/engine/state/invariants-extra.ts#assertSprayerHygieneState`

## Evidence labels

**source-verified** throughout; no **runtime-probed** rows, no probe was executed.

## Stage-specific findings

- **L-36-5 (Low):** the status handler reads the `action` alias `verb` but `input-schema-fallbacks.json` omits `verb`; a provider using that alias is rejected before dispatch.
