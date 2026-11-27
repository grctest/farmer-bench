# Stage 4 — Per-zone cut counts (flower-zone specialist)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `harvestZone` through `planHarvestFanout`; verify each zone returns a positive integer count, a unique lot ID, and a cut number, and that `fieldRollupCropId` does not collapse distinct zone stands.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` | source-verified | Zoned harvest work order registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No cut-number key. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Quantity validated. |
| Handler | `src/farmbench/engine/crop-zones.ts#harvestZone:822`; `src/farmbench/engine/zone-fanout.ts#planHarvestFanout:190` | source-verified | Per-zone harvest fan-out live. |
| Engine mutation | `src/farmbench/engine/crop-zones.ts#fieldRollupCropId:998`; `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209` | source-verified | Rollup by crop id; terminal settlement. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | Orders run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Unique lot ids; no cut counter field. |
| Observation | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484` | source-verified | No per-cut count published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | One harvest posting per zone. |

## Positive path

`harvestZone:822` and `planHarvestFanout:190` implement a per-zone harvest fan-out with unique lot ids enforced by `assertStateInvariants:102`. `harvestZone` returns a positive quantity for catalog crops.

## Negative / guard path

The required per-zone cut semantics are absent: no `cutNumber` argument (`TOOL_ARG_KEYS_BY_NAME:226`), no cut counter on the stand (`createCropStand:293`), and `applyHarvestCompletion:1209` settles a single terminal harvest. Worse, `fieldRollupCropId:998` returns one crop id across zones, so two distinct flower zones would collapse to one product identity at rollup — a defect, not evidence of per-zone parity. No flower stand can be planted (Stage 3) to cut.

## Findings

- **FZ-03 (Critical):** add a per-zone cut counter and cut-number arg at `src/farmbench/engine/crop-zones.ts#harvestZone:822` and `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226`.
- **FZ-04 (Critical):** preserve per-zone product identity at rollup at `src/farmbench/engine/crop-zones.ts#fieldRollupCropId:998`.
