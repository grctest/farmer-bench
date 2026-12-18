# Stage 2 — Work enabled and compatibility

**Stage verdict: Partially functional** (operator/skill/stall gates are live; no bound milking work order and `PARLOR_BUSY` is dead).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| A delivered parlor is required before milk can be collected; a serviced robotic milker is the only alternative | `tools/livestock/registry-livestock.ts#collectLivestock` lines 1282–1298 (`PREREQUISITE`, `enablingTool: buy_machine`) | source-verified | Pass |
| Lease-expired parlor refused with an actionable code | `collectLivestock` lines 1299–1312; `engine/machinery.ts#parlorLeaseExpired` | source-verified | Pass |
| Six stalls cap one session; `PARLOR_OVER_CAPACITY` on over-capacity | `collectLivestock` lines 1313–1339; `MachineState.parlorStalls` stamped from `equipment.stalls` in `buy_machine`/`lease_machine` | committed-artifact + source-verified | Pass (per-collect) |
| Operator skill, milker specialty, fatigue/shift cap and `operatorQualifiedForOperation('milking')` gate the collect | `collectLivestock` lines 1357–1378, `WORKER_SPECIALTIES.milker.minSkill`, `workerAvailable`, `workerWithinDailyShiftCap` | source-verified | Pass |
| `PARLOR_BUSY` within-day guard is reachable | `collectLivestock` lines 1340–1356 reads `parlorSessionCows`, but line 1473 writes `parlorSessionCows: 0` on every collect | source-verified | **MP-BUSY-DEAD (Low)** |
| Milking binds a machine, operator, herd and cow IDs through a dispatcher-normalized work order with an activation path | No milking work order exists; `queuedMilkingRejection` (lines 1181–1191) only sets `herd.milkingQueued = true`; `checkMachineConfigure` is a loader/implement/header gate and has no parlor caller | source-verified | **MP-MILK-WO (Medium)** |

## Complete trace

- **Public tool/action/schema.** The canonical action is `manage_livestock action:'collect', product:'milk'` (registered in `tools/livestock/livestock.ts#livestockToolEntries`; description names the parlor prerequisite). Handler keys admitted: `herdId`, `product`, `animalIds`, `workerId`, `force`, `unit`, `tankTempC` (echoed as ignored), via `input-schema-fallbacks.json` / `registry-types.ts`. There is no standalone `collect_products` tool or alias.
- **Registration/availability.** `TOOL_REGISTRY` uniqueness assertion; phase `M/A/E`; `availableToolsForState` requires the livestock domain. Herd must be `dairy_cow`, product `milk`.
- **Handler.** `collectLivestock`: resolves catalog product; resolves `milkedCowIds = explicitIds ?? cleanIds` where `cleanIds` filters dead animals and `checkAnimalSaleAllowed(cow, ticks).allowed` (lines 1274–1281, resolved parlor-cow finding); finds a delivered parlor; charges `milkingSessionHours(herd.head)` and a once-per-herd-day `parlorMilkingHours(herd.head, herd.milkingsPerDay ?? 2)` wage; enforces stall cap; selects a qualified worker or falls back to owner; refuses out-of-service/laid-up/grounded.
- **Engine mutation.** `applyMachineWear`, `breakdownHazard`/`rollBreakdown`, `linerHours` increment, worker `updateWorkerDay`, `recordOperatorHoursWorked` (lines 1805–1864); herd state `milkingsToday`, `lastMilkingOrdinal`, `milkingWagePaidOrdinal`, `milkingQueued: false`, `milkingParlorMachineId`, `bulkTankUsedL` (lines 1865–1892); per-cow `milkLbDay`, `scc`, `milkFatPct`, `milkProteinPct`, `saleBlocked: false`, `lastMilked*` (lines 1893–1924).
- **Scheduler/Night.** `engine/scheduler/capacity.ts#capacityResourcesForState` (lines ~414–437) reserves `parlorMilkingHours` for a live, delivered, non-grounded, non-laid-up parlor; the Night dairy tick consumes the accrued product units and bound-parlor condition (`livestock-tick.ts#...`, lines 1582–1612). No work order is created by collect.
- **Persisted state/invariants.** `MachineState.parlorStalls`, `parlorSessionCows`, `parlorOperatorHoursToday`; `HerdState.milkingParlorMachineId`, `milkingQueued`; invariants at `state/invariants-livestock.ts:101` (boolean type only) and `dispatcher.ts:1620`.
- **Observation/alert.** `get_dairy_status` publishes `milkingsPerDay`, `milkingsToday`, `milkingQueued`, `parlorQualified`; `get_machinery_status` publishes `parlorStalls`/`parlorSessionCows`/`linerHours`/`vacuumKpa`; `Observation.parlourCrew` publishes cadence and qualified crew.
- **Ledger/NAV.** Collect posts an inventory/livestock_sales ledger pair at catalog value (lines 1792–1804); a wage is charged through `labour`/work seams, not a cash ledger line at collect time; NAV carries parlor resale via `scoring.ts:780`.
- **Repeat/economical.** A retry re-resolves the same cow/labour/tank state; `milkingWagePaidOrdinal` prevents double day-wage; no work-order activation path means a worker-unavailable rejection is recovered only by a manual retry after `hire_worker`/`rest_worker`, and no test run was performed.

## Resolved since prior audit

- `parlor-cow` finding: `milkedCowIds` are filtered through `checkAnimalSaleAllowed` (lines 1274–1281) and additionally gated by `saleGateForHerd` with explicit ids (lines 1651–1665).

Back to [pack index](README.md).
