# Stage 4 — Tending (crops-only)

**Stage verdict:** Partially functional.

**Scope:** Scouting, pest/disease pressure, label and REI gates, weather windows, `manage_water_ops`, `set_tillage_system`, `terminate_crop`, cover crops/rotation and soil amendments; blocked work remains recoverable.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, `src/farmbench/tools/registry/soil-amendments.ts#soilAmendmentToolEntries` | source-verified | Tending tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` | source-verified | `irrigate_field` mm aliases. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gating. |
| Handler | `src/farmbench/tools/registry/field-work.ts:127-129` (`sprayThresholdBlock`) | source-verified | Fresh-scout and resistance gate. |
| Engine mutation | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/pests.ts#advancePestPressure` | source-verified | Label/pressure truth. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceWorkWindowNight`) | source-verified | Weather windows advance. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified | Actionable alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Application costs post. |

## Positive path

Scouting writes records with cash/owner-time costs; spray work orders are gated on fresh scout thresholds, labels, REI and resistance; blocked work queues with actionable resume conditions rather than being paid and forgotten.

## Negative / guard path

Zone-scoped `soil_test` validation under `realism_v1` is source-verified but not probed; no runtime claim. Rejected applications preserve the proposal for retry through the standard work-order paths.

## Findings

- None stage-unique source-verified; see [findings-and-fixes.md](findings-and-fixes.md).
