# Stage 4 — Hand cutting (minimum-input flower farmer)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `harvest_field` with `createLaborSystem`/`dailyLaborCycle` capacity; owner-hour charges, per-cut labor cost, hand-cut feasibility, fatigue exposure, and unique lot IDs for each repeat cut.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108`; `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` | source-verified | Harvest registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No `stemCount`/`cutNumber` key. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209` | source-verified | Single terminal harvest settlement. |
| Engine mutation | `src/farmbench/engine/labor-system.ts#createLaborSystem:719`, `#dailyLaborCycle:134`; `src/farmbench/engine/yield.ts#harvestedYield:75` | source-verified | Owner hours charged daily; yield is weight/volume. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Scheduler and Night run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard:111` | source-verified | Unique lots; owner exposure priced. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | — |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Labor/harvest cash posts. |

## Positive path

Hand-labor capacity is real: `createLaborSystem:719` and `dailyLaborCycle:134` charge owner hours against a daily cap, `ownerExposureHazard:111` prices fatigue/risk, and `runScheduler:599` binds work orders to qualified resources. For a supported crop, a harvest posts labor cash and mints a uniquely identified lot.

## Negative / guard path

There is no hand-cut action to bind. No `cutStemLot`/flower work order exists (no such source symbol), `TOOL_ARG_KEYS_BY_NAME:226` has no cut-count or stem-count key, and `harvestedYield:75` returns a weight/volume, not stems. `applyHarvestCompletion:1209` terminates the stand after one settlement, so per-cut labor cost and unique lot IDs for repeat cuts cannot be produced. Owner-hour charging exists but cannot be attributed to a cut. This is evidence of absence, not proof of a hand-cut loop.

## Findings

- **MF-03 (Critical):** add a hand-cut work order and per-cut labor charge at `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` and `src/farmbench/engine/crop-completion.ts#applyHarvestCompletion:1209`; see [findings-and-fixes.md](findings-and-fixes.md).
