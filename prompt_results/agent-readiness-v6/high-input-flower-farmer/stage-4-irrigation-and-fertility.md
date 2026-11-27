# Stage 4 — Irrigation and fertility (high-input premium flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `schedule_irrigation`, `schedule_fertigation`, and normal work-order completion; water/fert charges, `applyCropWorkOrderCompletion`, label and REI gates, weather windows, and paid inputs changing live quality/yield factors rather than only a log.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder:1757`, `#createFertilizerWorkOrder:903`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` (`schedule_fertigation`) | source-verified | Registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | Rate/product aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Product/label validation. |
| Handler | `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder:2066` | source-verified | Binds/queues with state-derived capacity. |
| Engine mutation | `src/farmbench/engine/agronomy.ts#createAgronomySystem:775`; `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394`; `src/farmbench/engine/phenology.ts#dailyQualityProduct:604` | source-verified | Water/N stress reaches live quality. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599` | source-verified | Work orders actually run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` (field chemical state, water date) | source-verified | Bounded carryover/REI. |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717` | source-verified | Weather windows/alerts visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Water/fertilizer charges post cash. |

## Positive path

Irrigation and fertility inputs are live for catalog crops: `createIrrigateWorkOrder:1757`/`createFertilizerWorkOrder:903` bind or queue via `maybeActivateCropWorkOrder:2066`, `runScheduler:599` activates them, `applyCropWorkOrderCompletion:2394` settles them, and `createAgronomySystem:775`/`dailyQualityProduct:604` change live quality/yield — not just a log. Label/REI and water-date invariants are enforced (`assertStateInvariants:102`).

## Negative / guard path

No flower stand exists to receive these inputs (Stages 1–2), so paid irrigation/fertigation cannot change a flower's grade or stem set. `floweringHeatGroup:1201` has no flower branch, so no flower-specific heat×water interaction is modeled. The generic mechanics are real but the persona cannot reach them.

## Findings

- **HF-01:** no flower crop to irrigate/fertigate; **HF-04:** no premium flower grade band consuming the quality change — see [findings-and-fixes.md](findings-and-fixes.md).
