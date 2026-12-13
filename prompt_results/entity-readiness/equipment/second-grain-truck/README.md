# Second grain truck (`grain_truck_second`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-08-second-grain-truck.md`
- Entity: the single `grain_truck_second` machine "Second grain truck", a second 25-short-ton T1 truck.
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, no dispatcher probe (no operator authorisation).
- Fixed frame recorded: ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn.
- Evidence labels: **source-verified**, **committed-artifact** (none), **runtime-probed** (none), **historical** (none used).

## Overall verdict

**Partially functional.**

The second unit is a distinct catalog entity with its own ID, prices, acquisition path and per-machine state, and the scheduler really does grant a second truck slot and refuse double-booking of one unit. The shared haul defects (one-way distance fuel, 56 lb/bu payload weight, unposted elevator queue idle) apply equally, and the economic parallelisation claim cannot be established without a run. The second unit is not in the starting fleet; it must be bought or leased.

### Technical-support result

Partially supported. Distinct identity, per-unit wear/service/repair/lay-up and the two-truck capacity accounting are source-verified. Stages 5, 8 and 12 carry the same partial/unverifiable gates as the first truck.

### Economic result

**Not established.** No fixed-seed run with and without the second truck. Catalog arithmetic: 4,500,000 c new / 2,362,500 c used / 101,250 c lease per month, 7-day lead, 25 short tons, 0.35 L/km, 300 L tank. Whether the extra bushels delivered before the harvest window closes repay the capital is a runtime question; the shared elevator queue (500 bu/h x 10 h/day) and dryer capacity are the named bottlenecks that can cap the benefit.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none (parallel bind is capacity-gated, not blocked) | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, refuelling | Partially functional | queue idle quoted but not posted; one-way distance fuel | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-exposure cap; `layUpRequested` branch unreachable | source-verified |
| 9 | Interaction with storage/handling | Fully functional | none | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | parallelisation economics unproven | source wiring only |

## Top findings

1. **S25-F01 Medium** - Road-haul fuel charges one-way distance per load. `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`.
2. **S25-F02 Medium** - Payload/GVW/axle math uses the 56 lb/bu default for all crops. `src/farmbench/engine/crop-haul.ts#haulLoadGate`.
3. **S25-F03 Medium** - Elevator queue idle is quoted but not posted on the haul path. `src/farmbench/tools/registry/logistics.ts` (`haul_load`, `settle_elevator`).
4. **S25-F04 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
5. **S25-F05 Low** - No hard six-exposure annual cap. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
6. **S25-F06 Low** - `applyMachineLayUp`'s `layUpRequested` branch is unreachable (`automatic = true`). `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.
7. **S25-F07 Low** - Truck capacity 893 bu (rounded) vs 892 bu (gate floor). `src/farmbench/engine/elevator.ts#truckCapacityBu`, `src/farmbench/engine/crop-haul.ts#haulLoadGate`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Deliverables

- [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md)
- [stage-02-work-enabled-compatibility.md](stage-02-work-enabled-compatibility.md)
- [stage-03-field-conditions.md](stage-03-field-conditions.md)
- [stage-04-settings-calibration.md](stage-04-settings-calibration.md)
- [stage-05-operation-capacity-refuelling.md](stage-05-operation-capacity-refuelling.md)
- [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
- [stage-07-repair-parts.md](stage-07-repair-parts.md)
- [stage-08-winter-layup-cold-start.md](stage-08-winter-layup-cold-start.md)
- [stage-09-storage-handling.md](stage-09-storage-handling.md)
- [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
