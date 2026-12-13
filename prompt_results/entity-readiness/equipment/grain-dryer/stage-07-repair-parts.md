# Stage 7 - Repair and parts

Verdict: **Partially functional** (source-verified). Finding GD-07 (Medium).

## Claim under test

A failed dryer is restorable through a real repair. `repairToolEntries` (and its structure-only slice) exposes the dryer with a matching schema; repair restores condition and clears the fault for a real price and delay; parts and labour post once. The `buy_automation` schema carries only generic keys. Availability is checked and a second claim cannot mint condition.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Machine repair | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` `repair_machine` operates on `state.machinery.machines` (headers/combines), not on `state.dryer` | source-verified |
| Structure repair | `#repairStructureToolEntries` 646-657 is exactly `repair_structure`, operating on `state.structures` | source-verified |
| Dryer repair | `serviceDryer` (`infrastructure-assets.ts` 2638-2682) is the only dryer restore - **no tool caller** | source-verified |
| Infrastructure repair | `repair_infrastructure_asset` accepts only `INFRASTRUCTURE_ASSET_KINDS` (149-176), which does not include a dryer | source-verified |
| buy_automation schema | `buy_automation` accepts `action`/`assetKind`/`linkedId` (and aliases); no `dryerId`/`capacityBuPerHour`/`fuelLitresPerBu` | source-verified |
| Double claim | Since no repair tool exists, there is no double-claim guard to exercise | source-verified |

## GD-07 (Medium): the dryer cannot be repaired or serviced through any public tool

`repair_machine` cannot target `state.dryer` (it is not in `machinery.machines`), `repair_structure` cannot (not in `state.structures`), and `repair_infrastructure_asset` rejects a dryer kind. `serviceDryer` is unreachable from the dispatcher. The `DRYER_BROKEN` refusal therefore points at an enabling tool that cannot enable it.

Fix: add a `manage_storage` action (`service_dryer`) that calls `serviceDryer`, or model the dryer as an infrastructure asset kind with repair support; keep one double-claim guard (`REPAIR_ALREADY_PENDING`-style). Positive regression: a broken dryer is serviced for the published cost and dries again. Negative: a second service in the same tick is refused without a second debit.

## Notes

- The prompt's claim that `repairToolEntries` exposes the dryer is prompt drift: it exposes machine repair only.
