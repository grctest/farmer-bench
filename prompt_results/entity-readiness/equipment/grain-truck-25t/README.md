# Grain truck + trailer (25 short tons) (`grain_truck_25t`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-07-grain-truck-25t.md`
- Entity: the single `grain_truck_25t` machine "Grain truck + trailer (25 short tons)", truck tier T1.
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run (no operator authorisation).
- Fixed frame recorded: ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn.
- Evidence labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

**Partially functional.**

The truck's core loop is wired in current source: catalog identity, new/used/lease acquisition with a 7-day new lead, the `haul_load` compliance gate (25-short-ton payload, 80,000 lb GVW, Feb-Apr 15,000 lb spring axle, 150-mile CDL farm exemption), distance fuel at 0.35 L/km from the 300 L tank, elevator queue throughput, wear/service/breakdown, repair, lay-up/cold exposure, storage/dryer interaction, sale/auction and NAV. Three Medium gaps (one-way road fuel, 56 lb/bu payload weight, unposted elevator queue idle) keep it below fully functional, and no fixed-seed run was executed.

### Technical-support result

Partially supported. Stages 1-4 and 6-7 and 9-11 pass their source-verifiable gates; stage 5 is partial (queue idle quoted but not settled; one-way distance fuel); stage 8 is partial (no hard 6-exposure cap; unreachable `layUpRequested` branch); stage 12's repeatable-and-economical gate is **not verifiable**.

### Economic result

**Not established.** No fixed-seed 365-day run was executed. Catalog arithmetic only: 4,000,000 c new / 2,100,000 c used / 90,000 c per month lease, 7-day lead, 0.35 L/km, 25 short tons, 300 L tank, 2,200,000 c starting resale at condition 60 / 6,500 h. Whether a hauling year clears the purchase is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, refuelling | Partially functional | queue idle cost quoted but not posted; one-way distance fuel | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-exposure cap; `layUpRequested` branch unreachable | source-verified |
| 9 | Interaction with storage/handling | Fully functional | none | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | repeatable-and-economical gate unproven | source wiring only |

## Top findings

1. **T25-F01 Medium** - Road-haul fuel charges the one-way distance times the load count, so a multi-load haul never pays the return leg. `src/farmbench/engine/machinery-system.ts#roadHaulBurnL`.
2. **T25-F02 Medium** - Payload/GVW/axle math uses the 56 lb/bu default for every crop, so heavier grain is under-weighed at the gate. `src/farmbench/engine/crop-haul.ts#haulLoadGate`.
3. **T25-F03 Medium** - The elevator queue idle/demurrage figure is computed and returned by `haul_load` and `settle_elevator` but never posted on that path; only `sell_spot` posts it. `src/farmbench/tools/registry/logistics.ts` (`haul_load`, `settle_elevator`).
4. **T25-F04 Low** - Cold-season wear multiplier is 4 (`COLD_WEAR_MULTIPLIER`), not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
5. **T25-F05 Low** - No hard 6-exposure annual cap: cold loss is attenuated by `coldExposureCount`, never capped. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
6. **T25-F06 Low** - `applyMachineLayUp` hard-codes `automatic = true`, so its `layUpRequested` branch is unreachable. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.
7. **T25-F07 Low** - `truckCapacityBu` rounds 892.86 up to 893 while `haulLoadGate` floors to 892; freight load count and gate capacity disagree by one bushel. `src/farmbench/engine/elevator.ts#truckCapacityBu`, `src/farmbench/engine/crop-haul.ts#haulLoadGate`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).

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
