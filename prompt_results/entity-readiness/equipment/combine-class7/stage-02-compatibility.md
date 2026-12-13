# Stage 2 - Work enabled and compatibility

Verdict: **Fully functional** (source-verified).

## Claim under test

The combine carries `harvest`, `unload_grain` and `transport_machine` with a 350 bu grain tank;
`checkMachineConfigure`/`headerCoversCrop` accept only a header whose crop scope covers the target;
a mismatched header yields the 18% `headerMismatchOutcome` loss rather than silently harvesting;
header switching costs 1 h at 8 kph; a matched header produces persisted grain inventory through
`harvestToInventory`.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Capabilities + 350 bu tank | catalog row; `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | source-verified |
| Header crop scope | `src/farmbench/engine/machinery.ts#headerCoversCrop` (1020-1026); activation crop-scope check `src/farmbench/tools/registry-work-order-activation.ts` 1430-1455 | source-verified |
| Header switch 1 h | `machinery.ts#HEADER_SWITCH_HOURS` (816); `checkMachineConfigure` 970-984 | source-verified |
| 8 kph switch travel | `#SWITCH_TRAVEL_KMH` (819); `#travelSpeedKphFor` (843-860) | source-verified |
| Combine mount gate | `checkMachineConfigure` 956-968 (a combine header requires a combine) | source-verified |
| Mismatch priced at 18% + 5% dockage | `src/farmbench/engine/harvest.ts#HEADER_MISMATCH_LOSS_PCT` (437) = 18, `#HEADER_MISMATCH_DOCKAGE_RATE` (440) = 0.05, `#headerMismatchOutcome` (454-469) | source-verified |
| Mismatch refused at order creation | `#headerMismatchAtOrder` (475-499) -> `IMPLEMENT_INCOMPATIBLE`, `configure_machine`; consumed at `crop-completion-harvest.ts` 858/1423 | source-verified |
| Grain to inventory | `src/farmbench/engine/harvest.ts#harvestToInventory`; completion keyed by order id | source-verified |

## Notes

The 18% mismatch branch is defence in depth: a legally created order cannot carry an incompatible header (it is refused at order creation with `IMPLEMENT_INCOMPATIBLE` and `configure_machine` as the enabling tool), so the priced loss is only reachable through a state change after booking. That is stronger than "silently harvesting", not weaker.
