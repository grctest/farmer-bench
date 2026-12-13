# TMR mixer wagon (`tmr_mixer`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-11-tmr-mixer.md`
- Entity: `tmr_mixer` "TMR mixer wagon", specialist T1 (catalog `mount: tractor`, `construct` capability).
- Evidence base: **source-only**. No `bun test`, full check chain, live model provider or dispatcher probe (no operator authorisation).
- Fixed frame: ruleset `realism_v1`, 365-day horizon, four phases/day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn.
- Evidence labels: **source-verified**, **committed-artifact** (none), **runtime-probed** (none), **historical** (none used).

## Overall verdict

**Partially functional.**

The ration loop is real: `mix_tmr` requires a delivered, serviceable wagon, consumes hay/silage/grain/mineral lots, posts fuel and wear, persists a `tmr-ration` lot with its component list and a 7-day dairy top-dress; `evaluateRation` reads the persisted components and applies an output multiplier, and the TMR top-dress adds 10% to milk. The wagon carries a live `tmr_mixer` calibration debit. The High gap is the wagon's fuel seam: the catalog publishes no tank, `mix_tmr` burns from a hardcoded 100 L fallback and persists that tank, while `refuel` refuses the same machine as an implement with no onboard tank - once drained, the mix loop has no working recovery.

### Technical-support result

Partially supported. Stages 1-4 and 6-7 and 9-11 pass their source-verifiable gates; stage 5 is partial (fuel dead-end); stage 8 is partial (no hard 6-exposure cap; dead lay-up request branch); stage 12 is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run. Catalog arithmetic: 3,500,000 c new / 1,800,000 c used / 78,000 c lease per month, 7-day lead, 5 L/h. Whether the ration's milk response repays the wagon is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst yard conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings, ration and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, buffers, refuel | Partially functional | wagon fuel cannot be refuelled (High) | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-exposure cap; dead lay-up request branch | source-verified |
| 9 | Interaction with the dairy | Fully functional | none | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Partially functional | fuel recovery path dead (same as TMR-F01) | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | economic gate unproven | source wiring only |

## Top findings

1. **TMR-F01 High** - `mix_tmr` burns diesel from a hardcoded 100 L fallback tank on a machine whose catalog tank is null and never stamps `fuelCapacityL`; `refuel` refuses that machine with `POWER_UNIT_REQUIRED`, so a drained wagon is unrecoverable. `src/farmbench/tools/registry/inputs.ts` (`TMR_DEFAULT_TANK_CAPACITY_L`, `mix_tmr`), `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`.
2. **TMR-F02 Low** - Flat +10% TMR top-dress has no health/SCC effect; skipping TMR is an opportunity cost (the ration-completeness multiplier is the separate real penalty). `src/farmbench/engine/livestock-tick-helpers.ts`.
3. **TMR-F03 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
4. **TMR-F04 Low** - No hard six-exposure annual cap. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
5. **TMR-F05 Low** - `applyMachineLayUp` request branch unreachable. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Deliverables

- [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md)
- [stage-02-work-enabled-compatibility.md](stage-02-work-enabled-compatibility.md)
- [stage-03-yard-conditions.md](stage-03-yard-conditions.md)
- [stage-04-settings-ration-calibration.md](stage-04-settings-ration-calibration.md)
- [stage-05-operation-capacity-refuelling.md](stage-05-operation-capacity-refuelling.md)
- [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
- [stage-07-repair-parts.md](stage-07-repair-parts.md)
- [stage-08-winter-layup-cold-start.md](stage-08-winter-layup-cold-start.md)
- [stage-09-dairy-interaction.md](stage-09-dairy-interaction.md)
- [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
