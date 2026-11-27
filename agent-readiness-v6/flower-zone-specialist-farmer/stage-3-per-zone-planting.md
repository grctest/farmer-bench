# Stage 3 — Per-zone planting (flower-zone specialist)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `plantZone` through `parseZoneScope`, `planPlantFanout`, and `bindRunnableCropWorkOrder`; verify `validateZonePlant`, acre bounds, seed/acre units, and `mixedFieldNotice` handling when zones disagree.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269`; `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108` | source-verified | Zoned planting work order registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `zone_scope`/`crop_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Crop id validated. |
| Handler | `src/farmbench/engine/crop-zones.ts#plantZone:427`, `#validateZonePlant:294`; `src/farmbench/engine/zone-fanout.ts#parseZoneScope:35`, `#planPlantFanout:141` | source-verified | Per-zone plant fan-out live. |
| Engine mutation | `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice:101`; `src/farmbench/engine/crop-zones.ts#withStandTelemetry:1259` | source-verified | Mixed-zone notices and telemetry written. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder:269` | source-verified | Binds/queues per zone. |
| Persisted state / invariants | `src/farmbench/engine/field-zones.ts#assertFieldZones:68`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Zone/stand bounds. |
| Observation | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts:484` | source-verified | Mixed-zone alerts published. |
| Ledger / NAV / scoring | `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre:193`; `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Seed/acre from catalog; cash posts. |

## Positive path

Per-zone planting is real for catalog crops: `parseZoneScope:35` resolves a zone scope, `planPlantFanout:141` emits per-zone work, `validateZonePlant:294` checks acre bounds, `plantZone:427` creates the stand, `bindRunnableCropWorkOrder:269` binds a resource or queues, and `mixedFieldNotice:101` emits a notice when zones disagree.

## Negative / guard path

The flower persona cannot plant: `CROP_IDS:43-59` has no flower, `validateZonePlant:294` validates against catalog ids, and `seedRateSeedsPerAcre:193` has no flower seed rate. `mixedFieldNotice:101` can only describe disagreement between supported crops. The per-zone machinery is sound but cannot name the persona's crop.

## Findings

- **FZ-01 (Critical):** no flower crop id — see [findings-and-fixes.md](findings-and-fixes.md).
