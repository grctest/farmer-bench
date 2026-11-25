# Stage 3 — Settings

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

cylinderConcaveMm, fanRpm, groundSpeedKph, rotorSpeedRpm and sieveOpeningMm passed to harvest_field (*): bounds, aliases, persisted effect data, rotor loss, cracked grain and downstream dockage; identify which helper live settlement consumes.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/field-work.ts#harvest_field — field_work, '*'` | one registered harvest entry | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#harvest_field` | all five settings plus snake_case aliases admitted | source-verified |
| Dispatcher validation | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | harvest_field requires fieldId | source-verified |
| Handler | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | validates and persists settings in effectData | source-verified |
| Engine mutation | `src/farmbench/engine/harvest.ts#combineLossFromSettings` | live completion writer for rotor loss and cracked grain | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | second Night writer for rotor/cracked loss | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#effectData settings fields` | settings persisted on work order | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | combine settings and notices surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` | cracked/downgraded grade reaches price | source-verified |

## Positive path

Bounded settings are persisted on the harvest work order and combineLossFromSettings has a live completion caller that reduces quantity and grades cracked grain.

## Negative / guard path

combineSettingsInBounds has no caller (V32-03) and a second Night writer double-applies loss (V32-01).

## Exact citations

- `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`
- `src/farmbench/engine/harvest.ts#combineLossFromSettings`
- `src/farmbench/engine/harvest.ts#combineSettingsInBounds`
- `src/farmbench/engine/machinery.ts#combineRotorLossPct`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V32-01 | High | double-counted loss. |
| V32-03 | Low | dead bounds helper. |
