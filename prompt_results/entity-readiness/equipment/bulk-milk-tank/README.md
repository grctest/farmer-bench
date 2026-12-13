# Bulk milk tank (`bulk_tank`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-13-bulk-milk-tank.md`
- Entity: `bulk_tank` "Bulk milk tank (2000 L)", specialist T1.
- Evidence base: **source-only**. No `bun test`, full check chain, live model provider or dispatcher probe (no operator authorisation).
- Fixed frame: ruleset `realism_v1`, 365-day horizon, four phases/day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn.
- Evidence labels: **source-verified**, **committed-artifact** (none), **runtime-probed** (none), **historical** (none used).

## Overall verdict

**Partially functional.**

The cooling loop is real: the 2,000 L catalog tank is a specialist T1 asset (2,200,000/1,100,000/50,000, 14-day lead), a bound tank is the herd's cooler, `nextTankTempC` warms toward ambient, applies the +3 C/tick cooler-failure rise, recovers at the serviced rate, and a 4 C safe maximum / 9 C full dump grades the milk that is then partly or wholly dumped. Tank condition and thermostat calibration (0.6 capacity factor when lapsed) reach cooling capacity. A `TANK_FULL` gate blocks milking. The Medium gap is the primary observation: it publishes temperature, cooling flag and dump share but not fill/headroom (TANK-HEADROOM-OBS), so pickup timing cannot be read from the observation alone.

### Technical-support result

Partially supported. Stages 1-7 and 9-11 pass their source-verifiable gates; stage 8 is partial (no hard 6-night cap; dead lay-up request branch); stage 12 is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run. Catalog arithmetic: 2,200,000 c new / 1,100,000 c used / 50,000 c per month lease, 14-day lead, 2,000 L. Whether shipped milk repays the tank is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings, targets and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, buffers, energy | Fully functional | none | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-night cap; dead lay-up request branch | source-verified |
| 9 | Interaction with the dairy | Partially functional | headroom absent from the primary observation (Medium) | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | economic gate unproven | source wiring only |

## Top findings

1. **BT-F01 Medium** - TANK-HEADROOM-OBS remains open: `bulkTankObservation` publishes `tankTempC`, `coolingOk`, `dumpShare` but no fill/headroom, so pickup timing is not readable from the primary observation. `src/farmbench/engine/dairy-operations.ts#bulkTankObservation`.
2. **BT-F02 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
3. **BT-F03 Low** - No hard six-night annual cap on cold exposure. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
4. **BT-F04 Low** - `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Deliverables

- [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md)
- [stage-02-work-enabled-compatibility.md](stage-02-work-enabled-compatibility.md)
- [stage-03-best-worst-conditions.md](stage-03-best-worst-conditions.md)
- [stage-04-settings-targets-calibration.md](stage-04-settings-targets-calibration.md)
- [stage-05-operation-capacity-buffers.md](stage-05-operation-capacity-buffers.md)
- [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
- [stage-07-repair-parts.md](stage-07-repair-parts.md)
- [stage-08-winter-layup-cold-start.md](stage-08-winter-layup-cold-start.md)
- [stage-09-dairy-interaction.md](stage-09-dairy-interaction.md)
- [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
