# Stage 5 — Operation and capacity

**Verdict: Partially functional.** Fill/draw are integer-safe and capacity-bound, wet-holding clocks start at intake and Night shrink removes bushels with a balanced ledger post. But drying/aeration do not clear the wet clock, so a lot made dry keeps paying wet-bin loss; there are no owner-hour/work-order bindings for fill/draw.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `store_grain`, `manage_storage move`, `manage_storage dry_batch`, `manage_storage aerate` (`tools/registry/storage.ts:1014-1504`). |
| Reachable | Pass | Existing lots/structures only; overfill returns data-rich refusal. |
| Executed | Pass | `transferGrainLot`, `grainQualityDecayBu`, `advanceWetHoldingClocks` all have live callers. |
| Effective | Partial | Bushels conserved on fill/draw; Night shrink correct; wet clock persists after drying (GB-03). |
| Observable + recoverable | Pass | `UNSAFE_STORAGE` carries overflow haul plan; `get_storage_status` publishes risk. |
| Settled + durable | Pass | `valueCents` reprorated on shrink; ledger `storage`/`inventory` posting; invariants check occupancy. |
| Repeatable + economical | Partial | Guard paths fail safely; no owner-hour binding (GB-08); economics not runtime-probed. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `storageCapacityAvailable` gates fill and refuses overfill unchanged | source-verified | `engine/storage-logistics.ts:229-234`; `tools/registry/storage.ts:1124-1131`, `:1197-1209` | Confirmed |
| `advanceWetHoldingClocks` starts/steps countdown | source-verified | `engine/storage-logistics.ts#advanceWetHoldingClocks` :263-313; `engine/market-system.ts:233-251`; `tools/registry/storage.ts:1288-1298` | Confirmed |
| `grainQualityDecayBu` / night shrink remove the right bushels | source-verified | `engine/storage-logistics.ts#grainQualityDecayBu` :415-438; `engine/drying.ts#grainNightShrinkLoss` :236-304; `engine/market-system.ts:326-372` | Confirmed |
| Two-point mixing limit triggers `binMixingSpoilageShare` when exceeded | source-verified | `engine/storage-logistics.ts#binMixingDecision` :562-589, `#binMixingSpoilageShare` :595-601; `engine/drying.ts:240-245` | Confirmed |
| Fill/draw work orders bind owner or hired hours and are idempotent | source-verified | `engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` :16-39 (no `store_grain`/`fill_bin`); `tools/registry/storage.ts:1053-1324` (synchronous, no hours) | **Not implemented** (GB-08) |
| Overfill leaves state unchanged | source-verified | `storage.ts:1197-1209`, `:721-765` (returns original `state`) | Confirmed |
| Drying/aeration clear the wet-holding clock | source-verified | `engine/drying.ts#dryGrainLot` :363-370, `#aerateGrainLot` :976-987 | **No** (GB-03) |

## Full trace

- **Public tool/action + exact schema.** `store_grain` (`lotId`, `structureId`); `manage_storage action=move` (`lotId`, `structureId`/`toStructureId`/`destinationStructureId`); `action=dry_batch` (`lotId`, `targetMoisturePct`, `availableHours`, `dryingTempC`; caller `capacityBuPerHour`/`fuelLitresPerBu`/`rateCentsPerBu` in `ignoredArgs`); `action=aerate` (`lotId`, `airflowHours`, `exchangeRatePerHour`). Schemas from `tools/input-schema-fallbacks.json`.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380`), `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`); validation `runner/tool-validation.ts#validateToolArgs` :39; dispatch `runner/dispatcher.ts#invokeTool` :798 with normalize at `:1387`.
- **Handler.** `store_grain` (`storage.ts:1053-1324`), `moveStorageLot` (`:647-790`), `dryBatch` (`:377-595`), `aerateStorage` (`:597-645`).
- **Engine mutation.** `transferGrainLot` (`engine/storage-logistics.ts:373-401`) changes only `storageStructureId`; `wetHoldingClockAtHarvest`/`withWetHoldingClockAtHarvest` (`engine/drying.ts:606-648`) stamp clocks; `dryGrainLot`/`aerateGrainLot` rewrite quantity/moisture/grade/value; `grainNightShrinkLoss` computes nightly loss including prep and mixing shares.
- **Scheduler/Night caller.** `createMarketSystem` (`engine/market-system.ts:129`) advances wet clocks each phase tick using `phaseWindow` elapsed hours (`:231-236`) and applies Night shrink (`:254-405`). `runTick` (`engine/tick.ts#runTick` :80-106) runs `markets` at slot index 10 after `scheduler`/`agronomy`.
- **Persisted state + invariants.** `InventoryLotState.quantity`, `valueCents`, `storageStructureId`, `wetHoldingHours`, `wetHoldingLimitHours`, `moisturePct` (`engine/state/storage-state.ts:27-59`). `assertStorageAssignments` (`engine/state/invariants.ts:371-440`) checks unit match and occupancy capacity; `assertStateInvariants` (`:89`) runs each tick and on persisted reads.
- **Observation/alert.** `grainStorageView` (`engine/observe-views.ts:282-330`) exposes capacity/used/free/moisture/grade; `get_storage_status` (`observability.ts:128-179`) exposes wet hours, risk, next-day spoilage; notices `WET_HOLDING_LIMIT`, `SILO_HEATING`, `WET_HOLDING_SPOILAGE` (`market-system.ts:242-249`, `:342-349`, `:484-497`).
- **Ledger/NAV settlement.** Shrink: `storage` debit / `inventory` credit (`market-system.ts:384-405`); drying: `storage`/`cash` (`storage.ts:460-474`); aeration: `utilities`/`cash` (`engine/drying.ts:945-953`). Stored lot value feeds NAV inventory (`engine/scoring.ts:452-462`).

## Findings

- **GB-03 (High)** — wet-holding clocks survive drying/aeration and continue to price wet-bin loss on dry grain.
- **GB-08 (Medium)** — fill/draw have no owner-hour/work-order binding or queue-with-activation path.
- **GB-01 (High)** — global failed-asset multiplier also applies to these stored lots (see stage 6).
