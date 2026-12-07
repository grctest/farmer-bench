# Second grain truck (`grain_truck_second`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-08-second-grain-truck.md`
- Entity: the single `grain_truck_second` machine "Second grain truck", a second unit of the 25-short-ton truck class.
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run (no operator authorisation).
- Fixed frame recorded: ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn.
- Evidence labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

**Partially functional.**

The second truck is a genuinely distinct catalog ID with its own purchase path, per-machine state (condition, hours, tank, calibration, service clock, repair, lay-up, sale) and a scheduler that allocates two truck slots to two distinct machines. The **parallelisation claim is technically supported but economically unproven**: crew hours (`crew = 1 + employed`), the shared elevator queue and the shared dryer are real bottlenecks that can cap the second truck's benefit, and no fixed-seed run was executed to measure it. The same two documented truck gaps (one-way distance fuel, 56 lb/bu payload default) apply.

### Technical-support result

Partially supported. Stages 1-4 and 6-12 pass their source-verifiable gates; stage 5 is partial (distance fuel); stage 12's Repeatable & economical gate is **not verifiable** because the parallelisation payoff is economic.

### Economic result

**Not established.** No fixed-seed run was executed. Catalog arithmetic: 4,500,000 c new / 2,362,500 c used / 101,250 c per month lease, 0.35 L/km, 25 short tons. Whether the extra capital earns its keep against the shared bottlenecks is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | parallel bind supported; crew-bound | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4 vs 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, refuelling | Partially functional | distance fuel one-way per load | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none (per-unit independence) | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-exposure cap | source-verified |
| 9 | Interaction with storage/handling | Fully functional | shared dryer caps the benefit | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | economic parallelisation unproven | source-verified wiring only |

## Top findings

1. **S2-F01 Medium** - The parallelisation claim is bounded by shared crew hours, the elevator queue and the dryer; two truck slots exist but the crew (`1 + employed`) can serialise them. `src/farmbench/engine/scheduler/capacity.ts:370-381`, `src/farmbench/engine/scheduler/index.ts:518`.
2. **S2-F02 Medium** - Distance fuel charges one-way distance per load per truck. `src/farmbench/engine/machinery-system.ts:800-835`.
3. **S2-F03 Medium** - Payload/GVW/axle math uses a 56 lb/bu default for every crop. `src/farmbench/engine/crop-haul.ts:405-416`.
4. **S2-F04 Low** - `elevatorQueueWaitMinutes` is a dead duplicate of the live `elevatorQueueCost`. `src/farmbench/engine/storage-logistics.ts:745`.
5. **S2-F05 Low** - Cold wear multiplier is 4, and there is no hard 6-exposure cap. `src/farmbench/engine/machinery.ts:181`, `src/farmbench/engine/machinery-system.ts:2574-2593`.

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
