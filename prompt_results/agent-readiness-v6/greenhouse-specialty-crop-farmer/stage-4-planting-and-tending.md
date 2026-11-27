# Stage 4 — Planting and tending (greenhouse)

**Stage verdict:** Partially functional.

**Scope:** `plant_field`, `manage_greenhouse scout/beneficials`, `release_beneficials`, normal spray work orders, label/REI gates, weather windows; sticky-card observations and biologicals changing live pest/yield factors.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | source-verified | Tending tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified | Field/product/rate aliases. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase/square gate. |
| Handler | `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` (202) | source-verified | Sticky card read. |
| Engine mutation | `src/farmbench/engine/beneficials.ts#releaseBeneficials` (71), `#beneficialFieldFactor` (132), `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` (340) | source-verified | Biological/pest and label effects. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Spray/work windows. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertGreenhouseState` | source-verified | Protected-field bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Spray costs post. |

## Positive path

Planting and spray work orders obey label/REI and weather gates; beneficial releases write persisted records and `beneficialFieldFactor` feeds pest/yield factors.

## Negative / guard path

Sticky-card observations are read-only counts; whether they drive spray decisions was not runtime-probed, so no effectiveness claim is made. Biological suppression being crop-blind is not re-reported without current-source confirmation.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
