# Stage 2 - Work enabled and compatibility

Verdict: **Fully functional** (source-verified).

## Claim under test

The combine carries `harvest`, `unload_grain` and `transport_machine` with a 420 bu grain tank;
`checkMachineConfigure`/`headerCoversCrop` accept only a header whose crop scope covers the target;
a mismatched header yields the 18% `headerMismatchOutcome` loss rather than silently harvesting;
header switching costs 1 h at 8 kph; a matched header produces persisted grain inventory through
`harvestToInventory`; the larger tank buffers longer before an unload.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Capabilities + 420 bu | catalog row; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Header crop scope | `src/farmbench/engine/machinery.ts#headerCoversCrop` (1020-1026); activation `src/farmbench/tools/registry-work-order-activation.ts` 1430-1455 | source-verified |
| Header switch 1 h | `#HEADER_SWITCH_HOURS` (816); `checkMachineConfigure` 970-984 | source-verified |
| 8 kph switch travel | `#SWITCH_TRAVEL_KMH` (819); `#travelSpeedKphFor` (843-860) | source-verified |
| Combine mount gate | `checkMachineConfigure` 956-968 | source-verified |
| Mismatch 18% + 5% dockage | `src/farmbench/engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT` (437), `#HEADER_MISMATCH_DOCKAGE_RATE` (440), `#headerMismatchOutcome` (454-469) | source-verified |
| Mismatch refused at order creation | `#headerMismatchAtOrder` (475-499) -> `IMPLEMENT_INCOMPATIBLE`, `configure_machine` | source-verified |
| Grain to inventory | `src/farmbench/engine/harvest.ts#harvestToInventory`; completion keyed by order id | source-verified |
| Larger tank buffers longer | grain tank capacity is stamped from the catalog (`buy_machine` `grainTankCapacityBu`), so 420 bu vs 350 bu | source-verified |

## Notes

The tank is a buffer, not an infinite store: the pass stops at capacity and names the unload path.
The 18% mismatch branch is defence in depth behind the order-creation refusal.
