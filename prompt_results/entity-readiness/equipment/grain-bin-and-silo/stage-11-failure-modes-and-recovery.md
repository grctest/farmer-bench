# Stage 11 — Failure modes and recovery

**Verdict: Partially functional.** Overfill, moisture spread, unsafe entry, unknown/duplicate IDs, and double sale have specific non-destructive codes. Failed-bin storage, heating loss and the universal sample-grade gate are missing; invariants do not check failed-bin occupancy or enforce bushel conservation across a tick.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `store_grain`, `manage_storage`, `repair_structure`, `protect_flood_assets`, `sell_structure`, `inspect_infrastructure_asset` all registered once. |
| Reachable | Pass | All failure-trigger tools reachable in `M/A/E`; Night failures automatic. |
| Executed | Pass | Rejections return original `state` (`storage.ts:1197-1209`, `:1233-1245`; `structures.ts:90-101`; `bin-entry.ts:104-120`). |
| Effective | Partial | Rejections non-destructive; heating and failed-bin effects incomplete. |
| Observable + recoverable | Pass | Codes `UNSAFE_STORAGE`, `BIN_MOISTURE_SPREAD`, `ENTRY_DENIED`, `PRECONDITION_FAILED`, `UNKNOWN_STRUCTURE`, `SILO_HEATING`, `FLOOD_ASSET_DAMAGE`, `INFRASTRUCTURE_FAILED` with enabling tools. |
| Settled + durable | Partial | Ledger balanced and IDs unique; no invariant for failed-bin rate or total-bushel conservation. |
| Repeatable + economical | Partial | Guard paths fail safely; economics not runtime-probed. |

## Evidence matrix

| Failure | Code / behaviour | Class | Source (file:line) | Recovery |
|---|---|---|---|---|
| Overfill | `UNSAFE_STORAGE`, state unchanged, overflow haul plan | source-verified | `tools/registry/storage.ts:721-765`, `:1197-1209` | Aerate/draw/haul overflow |
| Moisture spread >2 pts | `BIN_MOISTURE_SPREAD`, state unchanged | source-verified | `storage.ts:1229-1246`; `engine/storage-logistics.ts#binMixingDecision` :562-589 | Re-bin/dry then re-store |
| Unsafe entry | `ENTRY_DENIED` + reasons, entry record still written but no loss | source-verified | `engine/bin-entry.ts:62-121`, `:211-216` | Supply O2/harness/observer |
| Failed bin/silo | `INFRASTRUCTURE_FAILED` notice; **no store_grain refusal** | source-verified | `engine/infrastructure-assets.ts:717-722`; `storage.ts:1053-1324` | `repair_infrastructure_asset`, but not linked to hopper bin (GB-01/10) |
| Heating event | `SILO_HEATING` notice; **no bushel loss** | source-verified | `engine/market-system.ts:333-350`; `storage-logistics.ts:527-534` (no caller) | `manage_storage aerate` (ineffective while clock persists, GB-03) |
| Storm/flood | `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`, condition/resale debit | source-verified | `engine/infrastructure-assets.ts:411-424`, `:520-533`; `engine/events.ts:610,631` | `repair_structure`, `protect_flood_assets` |
| Sale of disposed structure | `UNKNOWN_STRUCTURE` | source-verified | `tools/registry/structures.ts:80-89` | Re-list impossible (no reacquisition, GB-02) |
| Double sale of grain | `consumeInventoryQuantity` throws on unknown/overdraw; lot removed on full take | source-verified | `engine/storage-logistics.ts#consumeInventoryQuantity` :339-370 | n/a |
| Invariants: failed-bin healthy rate / bushel conservation | **not enforced** | source-verified | `engine/state/invariants.ts#assertStorageAssignments` :371-440 (capacity/unit/clock only) | No guard |

## Full trace

- **Public tool/action + exact schema.** Same failure-trigger tools as stage 11 matrix; `get_bin_safety_status`, `get_storage_status`, `get_infrastructure_status`, `get_structure_status` for diagnosis; generated closed schemas from `tools/input-schema-fallbacks.json`.
- **Registration/availability predicate.** `TOOL_REGISTRY` (`tools/registry.ts:380-429`), duplicate throw (`:432-441`), `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`); dispatcher `invokeTool` (`runner/dispatcher.ts:798`) validates (`:1169`) and normalizes (`:1387`) before handler.
- **Handler.** Rejection branches in `tools/registry/storage.ts`, `tools/registry/structures.ts`, `tools/registry/infrastructure.ts`, `engine/bin-entry.ts#performBinEntry`.
- **Engine mutation.** On rejection handlers return the input `state` unchanged; on acceptance mutations are `transferGrainLot` (`engine/storage-logistics.ts:373`), `recordBinEntry` (`engine/bin-entry.ts:173`), `applyEffects` ledger posts (`engine/effects.ts`), `postLedgerEntry` (`engine/ledger.ts:132`).
- **Scheduler/Night caller.** Night failures via `advanceInfrastructureNight` (`engine/infrastructure-assets.ts:641`) called by `runNightAutomations` (`engine/automation.ts:318`) at night close (`engine/scheduler/index.ts:1329-1336`); heating/wet notices via `createMarketSystem` (`engine/market-system.ts:129`).
- **Persisted state + invariants.** `assertStateInvariants` (`engine/state/invariants.ts:89`): structural uniqueness (`:803-808`), ledger cash (hub), storage assignments (`:371-440`), bin prep (`:342-366`), bin entry (`engine/bin-entry.ts:264-293`), infrastructure (`engine/infrastructure-assets.ts:540-638`). No failed-bin-rate or conservation check.
- **Observation/alert.** Codes listed in matrix; `noticeEnablingTool` (`engine/observe-alerts.ts`) and `buildObservation` (`engine/observe.ts:1669`) surface deadlines/alerts.
- **Ledger/NAV settlement.** Shrink and dust losses post balanced pairs (`engine/market-system.ts:384-405`, `engine/bin-entry.ts:223-231`); sales/repairs post once; NAV reconciles (`engine/scoring.ts:868-877`).

## Findings

- **GB-01 (High)** — failed infrastructure multiplies spoilage globally and does not gate storage into the failed bin.
- **GB-04 (High)** — heating rejection/recovery has no economic consequence.
- **GB-03 (High)** — the aerate recovery does not stop the wet clock.
- **GB-05 (High)** — Night limit fills bypass the sample-grade gate.
- **GB-02 (High)** — sale is terminal with no re-list/rebuild path.
- **GB-10 (Medium)** — repair does not clear the linked failed flag.
