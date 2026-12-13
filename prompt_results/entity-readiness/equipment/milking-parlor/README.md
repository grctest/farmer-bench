# Milking parlor (`milking_parlor`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-12-milking-parlor.md`
- Entity: `milking_parlor` "Milking parlor (6-stall)", specialist T1, 6 stalls.
- Evidence base: **source-only**. No `bun test`, full check chain, live model provider or dispatcher probe (no operator authorisation).
- Fixed frame: ruleset `realism_v1`, 365-day horizon, four phases/day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn.
- Evidence labels: **source-verified**, **committed-artifact** (none), **runtime-probed** (none), **historical** (none used).

## Overall verdict

**Partially functional.**

The parlor is real and load-bearing: specialist T1 catalog row (9,000,000/4,500,000/200,000, 28-day lead, 6 stalls), milking requires a delivered parlor or serviced robot, stalls cap concurrent cows (`PARLOR_OVER_CAPACITY`), session state persists, operator-hours scale with head and cadence (`parlorMilkingHours`), mastitis rates key on persisted milkings/day (.004 at 2x, .008 at 3x), overdue calibration raises SCC and cuts components, withdrawal/tank gates exclude milk, and per-cow milk/SCC flows to the tank and sale. A Medium observation gap (no consolidated parlour-crew view, MK-02) and Low cold/lay-up items keep it below fully functional; economics are not established.

### Technical-support result

Partially supported. Stages 1-7 and 9-11 pass their source-verifiable gates; stage 8 is partial (no hard 6-night cap; dead lay-up request branch); stage 12 is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run. Catalog arithmetic: 9,000,000 c new / 4,500,000 c used / 200,000 c per month lease, 28-day lead, 2.5 h per 40 cows per milking. Whether milk receipts repay the parlor is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings, hygiene and calibration | Fully functional | none (Low: liner hours tracked, not consumed) | source-verified |
| 5 | Operation, capacity, scheduling | Fully functional | none | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-night cap; dead lay-up request branch | source-verified |
| 9 | Interaction with the dairy | Fully functional | none | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | economic gate unproven | source wiring only |

## Top findings

1. **MK-F01 Medium** - No consolidated parlour-crew observation: `parlorOperatorHoursToday`/session state are persisted and shown per machine in `get_machinery_status`, but `buildObservation` has no crew view (MK-02 remains open). `src/farmbench/engine/observe.ts#buildObservation`.
2. **MK-F02 Low** - Liner hours accumulate and are published but no quality/mastitis calculation consumes them; calibration is the only live vacuum/liner seam. `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/registry/machinery.ts` (`linerHours`).
3. **MK-F03 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
4. **MK-F04 Low** - No hard six-night annual cap on cold exposure. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
5. **MK-F05 Low** - `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Deliverables

- [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md)
- [stage-02-work-enabled-compatibility.md](stage-02-work-enabled-compatibility.md)
- [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md)
- [stage-04-settings-hygiene-calibration.md](stage-04-settings-hygiene-calibration.md)
- [stage-05-operation-capacity-scheduling.md](stage-05-operation-capacity-scheduling.md)
- [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
- [stage-07-repair-parts.md](stage-07-repair-parts.md)
- [stage-08-winter-layup-cold-start.md](stage-08-winter-layup-cold-start.md)
- [stage-09-dairy-interaction.md](stage-09-dairy-interaction.md)
- [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
