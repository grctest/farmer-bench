# Grain truck + trailer (25 short tons) (`grain_truck_25t`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-07-grain-truck-25t.md`
- Entity: the single `grain_truck_25t` machine "Grain truck + trailer (25 short tons)", truck tier T1.
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run (no operator authorisation).
- Fixed frame recorded: ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn.
- Evidence labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

**Partially functional.**

The grain truck's core loop is wired: catalog identity, acquisition (new/used/lease, 7-day new lead), the `haul_load` compliance gate (payload, 80,000 lb GVW, Feb-Apr 15,000 lb spring axle, 150-mile CDL exemption through the scheduler), distance-based fuel at 0.35 L/km, elevator queue cost, wear/service/breakdown, repair, lay-up/cold, storage/dryer interaction, sale/auction and NAV. Two documented fuel/payload gaps and one dead helper keep it below fully functional, and the economic gate is not established without a run.

### Technical-support result

Partially supported. Stages 1-4 and 6-12 pass their source-verifiable gates; stage 5 is partial because of the distance-fuel gap; stage 12's Repeatable & economical gate is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run was executed. Catalog arithmetic: 4,000,000 c new / 2,100,000 c used / 90,000 c per month lease, 0.35 L/km, 25 short tons, 300 L tank. Whether a hauling year clears the purchase is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none (Low: `validateMachine` private) | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4 vs 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, refuelling | Partially functional | distance fuel charges one-way per load | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | "at most 6 exposures" not implemented as a cap | source-verified |
| 9 | Interaction with storage/handling | Fully functional | none (dryer is a real bottleneck) | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | Repeatable & economical gate unproven | source-verified wiring only |

## Top findings

1. **T25-F01 Medium** - Road haul fuel charges the progressed one-way distance times the load count, not a round trip; a multi-load haul under-charges the return leg. `src/farmbench/engine/machinery-system.ts:800-835`.
2. **T25-F02 Medium** - Payload/GVW/axle math uses a 56 lb/bu default for every crop, so heavier grains (e.g. wheat at ~60 lb/bu) are under-weighed and can pass an overweight gate. Scope (enhancement pass): also `registry-work-order-activation.ts:590-594`, `scheduler/index.ts:452`, `observe-views.ts:3006` and `truckLoadsForBushels` (`elevator.ts:94-102`, fixed 25-ton payload). `src/farmbench/engine/crop-haul.ts:405-416`.
3. **T25-F03 Low** - `elevatorQueueWaitMinutes` is exported with no production caller; the live queue cost is `elevatorQueueCost` in `elevator.ts`. `src/farmbench/engine/storage-logistics.ts:745`.
4. **T25-F04 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts:181`.
5. **T25-F05 Low** - No hard 6-exposure annual cap on cold exposure. `src/farmbench/engine/machinery-system.ts:2574-2593`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method and limits: [verification.md](verification.md).

## Enhancement pass

Verdict unchanged (Partially functional; economic result not established). Re-verified: 4
confirmed (T25-F01, T25-F03, T25-F04, T25-F05), 1 corrected (T25-F02 scope), 0 invalidated, 0
new. The catalog-absent no-op in `haulLoadGate` was examined and rejected as a finding because
`lat.md/crop-operations.md` documents it as intentional. No runtime probe was performed.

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
