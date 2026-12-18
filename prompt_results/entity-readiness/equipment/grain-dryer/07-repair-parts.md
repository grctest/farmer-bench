# Stage 7: Repair and parts

**Stage verdict: Not functional** — **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | FAIL | `repairToolEntries` exposes `repair_machine`/`repair_structure`; neither has a dryer schema key or dryer id. |
| Reachable | FAIL | No repair action accepts a dryer id. |
| Executed | FAIL | No handler calls `serviceDryer` or any dryer repair writer. |
| Effective | FAIL | A failed dryer's condition/fault is never restored by a public path. |
| Observable and recoverable | FAIL | `DRYER_BROKEN` names `repair_infrastructure_asset`, which returns `UNKNOWN_ID` for a dryer. |
| Settled and durable | PARTIAL | `repairDryer`'s would-be 15,000c posting is dead code; no parts/labour ledger line is reachable. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run; no double-claim guard is reachable. |

## Complete trace

- **Public tool/action + schema.** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (line 53+) contains `repair_machine` (machineId, conditionGain, vendor, workerId, express) and `repair_structure` (structureId, conditionGain; line 502+). `#repairStructureToolEntries` (line 742) is a filter of the same array. **No entry has `dryerId`, `capacityBuPerHour`, `fuelLitresPerBu` or a dryer kind** — source-verified. `buy_automation` schema (`input-schema-fallbacks.json#buy_automation`) carries only `action`/`assetKind`/`kind`/`linkedId`, as the prompt notes; there is no dryer-specific key to rely on.
- **Registration / availability predicate.** `repair_infrastructure_asset` (`infrastructure.ts#301-315`) resolves ids only in `state.extendedSystems?.infrastructure?.assets`, so a dryer id is refused `UNKNOWN_ID`. `repair_structure` resolves only `state.structures`. `service_automation` (`operations.ts#828-854`) targets automation assets, not the dryer asset it might controller-enable.
- **Handler / engine mutation.** `src/farmbench/engine/infrastructure-assets.ts#serviceDryer` (2607-2658) is the only dryer repair writer (clears `outOfService`, sets `conditionPct: 100`, posts 15,000c) — no caller. `src/farmbench/engine/machinery.ts#repairMachine` operates on machines only; `repairMachineQuote` likewise. No parts workflow (`shop.ts#openRepairJob`) accepts a dryer.
- **Scheduler/Night caller.** None. No `repair_dryer` work order or Night recovery exists.
- **Persisted state / invariants.** `assertDryerAssetState` (#1230-1259) would accept a restored condition, but no writer sets it.
- **Observation / alert.** `DRYER_BROKEN.data.enablingTool = 'repair_infrastructure_asset'` (`storage.ts#1216`) is a dead-end hint; `AUTOMATION_DRYER_UNSERVICED` (`automation-effects.ts#809`) says "repair it with manage_storage", where no repair action exists.
- **Ledger/NAV.** No reachable parts/labour posting; with `serviceDryer` dead, the 15,000c repairs/cash line never posts once — a double-claim guard cannot be exercised because there is no claim path.
- **Evidence class:** source-verified.

## Entity-specific checks

- Dryer exposed with matching repair schema? **No.**
- Repair restores condition and clears fault for a price/delay? **Not through any tool** (`serviceDryer` is dead).
- Parts and labour post once? **No reachable posting.**
- Second repair claim cannot mint condition/erase fault twice? **Trivially** — no first claim exists; the fix must add a once key.

## Findings

- **GD-RECOVERY — High** — broken dryer cannot be repaired; misleading enabling tools.
- **GD-06 — High** — no dryer asset for a repair to act on.
- **GD-WEATHER — Medium** — no storm-induced failure to repair.

Back to the [pack index](../README.md).
