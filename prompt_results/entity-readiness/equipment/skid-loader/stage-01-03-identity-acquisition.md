# Stages 1-3: identity/acquisition, work compatibility, field conditions

Entity `skid_loader`. Seed 42, current ruleset, "standard diversified farm", 365 days.

## Stage 1 - Identity, catalog and acquisition

The catalog row is a T1 `loader`, `self_propelled`, `construct` only, 5 L/h, 70 L tank,
3,000,000c new / 1,575,000c used / 67,500c/month lease, lead 0
(source-verified: `src/farmbench/catalog/data/equipment.json:411-439`).
`EQUIPMENT_OPERATIONS` includes `construct` (`src/farmbench/catalog/equipment.ts:8-30`).
`parseEquipmentCatalog` de-duplicates ids and calls `validateMachine`
(`src/farmbench/catalog/equipment.ts:191-224`, `:227-259`). `get_machinery_status`
publishes every catalog machine with tier/lead/prices and every owned machine's condition,
hours, service countdown, resale and NAV basis (`src/farmbench/tools/registry/machinery.ts:628-815`).

| Claim | Evidence | Class |
|---|---|---|
| One catalog row, T1 loader, construct, 5 L/h, 70 L, 0-day lead | equipment.json:411-439 | source-verified |
| `construct` is a published operation | catalog/equipment.ts:28 | source-verified |
| Duplicate id rejected | catalog/equipment.ts:198-204 | source-verified |
| Used mint condition 58 / 2000 h | engine/machinery.ts:639; registry/machinery.ts:1154-1156 | source-verified |
| Used lead forced to 0 | registry/machinery.ts:882 | source-verified |
| Cash/asset post once via `applyEffects` + `buyMachine(cashAlreadyPosted)` | registry/machinery.ts:1235-1255; equipment-acquisition.ts:53-80 | source-verified |
| Sale/auction posts cash, equipment, gain/loss | registry/machinery.ts:1504-1555; machinery-auction.ts:259-330 | source-verified |
| NAV includes machine resale | engine/scoring.ts:574-575, 681, 703 | source-verified |

Stage result: **fully functional**. Prices and the 0-day lead are catalog truth; the
handler, not the caller, mints the id (`nextMachineId`, registry/machinery.ts:287-295).

## Stage 2 - Work enabled and compatibility

`construct` work orders are stamped with a catalog attachment requirement
(`requiredAttachmentId`) and the scheduler enforces it when present
(`src/farmbench/engine/scheduler/machine-capability.ts:380-398`). Configuration runs the
loader suitability/overload gate through `checkMachineConfigure`
(`src/farmbench/engine/machinery.ts:832-964`), with 0.5 h attach and 8 kph switch travel
(`:761`, `:766`, `:942-957`). The switch hours are charged to a live bound order
(`src/farmbench/tools/registry/machinery-configure.ts:598-653`).

| Claim | Evidence | Class |
|---|---|---|
| Attach switch 0.5 h, 8 kph | machinery.ts:761,766,942-957 | source-verified |
| Configure charges bound order | machinery-configure.ts:598-653 | source-verified |
| Construct order can require a specific attachment | machine-capability.ts:380-398 | source-verified |
| Loader gate runs at configure | machinery.ts:871-895 | source-verified |

**Gap (SL-01).** The gate only runs when an attachment id is known
(`machinery.ts:871-895`), and the base `skid_loader` is itself rated suitable for
`grade/dig/lift/carry` (`src/farmbench/engine/application-constraints.ts:1999`). A bare
loader with no attachment is therefore never refused for a construct sub-task unless the
order itself names `requiredAttachmentId`. Stage result: **partially functional**.

## Stage 3 - Best and worst field conditions

`weatherWearMultiplier` applies x2.5 on mud (water fraction >= 0.85), x1.6 frozen
(< 2 C) and x1.5 when forcing an untrafficable site
(`src/farmbench/engine/machinery.ts:173-216`). `machineGrounded` is condition < 40
(`:636`, `:705-707`), and `machineWorkRateFactor` returns 0 below that (`:374-381`).
`machineFuelBurnL` is hours x rate x (1 + uplifts) (`:1458-1489`). On the Night pass the
wear factor is `(freezing ? COLD_WEAR_MULTIPLIER : 0.5)` (`src/farmbench/engine/machinery-system.ts:449-451`).

| Claim | Evidence | Class |
|---|---|---|
| Mud x2.5 / frozen x1.6 / forced x1.5 | machinery.ts:204-215 | source-verified |
| Grounded at condition < 40 | machinery.ts:636,705-707 | source-verified |
| Work rate 0 when grounded | machinery.ts:374-381 | source-verified |
| Burn helper pure, reserve handled by caller | machinery.ts:1458-1489; machinery-system.ts:420-430 | source-verified |
| Cold-season wear factor | machinery-system.ts:449-451 | source-verified |

**Gap (SL-02).** `COLD_WEAR_MULTIPLIER` is `4` (`machinery.ts:181`) and is used as the
whole cold-season factor, so cold work is 8x the in-season 0.5, not the documented 2x.
Its own doc comment calls it an "Extra wear multiplier", which the use does not match.
Stage result: **fully functional for reachability/effect, with a numeric drift finding**.
