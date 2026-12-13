# Irrigation pivot (`irrigation_pivot`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-10-irrigation-pivot.md`
- Entity: `irrigation_pivot` "Irrigation pivot (installed per field)", irrigation asset, tier T2.
- Evidence base: **source-only**. No `bun test`, full check chain, live model provider or dispatcher probe (no operator authorisation).
- Fixed frame: ruleset `realism_v1`, 365-day horizon, four phases/day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn.
- Evidence labels: **source-verified**, **committed-artifact** (none), **runtime-probed** (none), **historical** (none used).

## Overall verdict

**Partially functional.**

The asset is real and wired: T2 catalog row, 12,000,000 c new with a 28-day lead, `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE`, `irrigate_run`/`winterise_irrigation` capabilities, installed-field binding that refuses a wrong-field order (`WRONG_FIELD`), irrigation feasibility against water rights/well capacity, zone water-balance mutation on completion, 100 L tank at 12 L/h, per-machine wear/service/breakdown/repair, resale/auction/NAV, and a deterministic field burst-pipe consequence past day 280. The Medium gap is that winterisation is a field-level action that auto-completes and posts its fee without binding a delivered pivot, so the pivot's own winterisation capability is not enforced; shared cold-exposure Lows apply.

### Technical-support result

Partially supported. Stages 1-7 and 9-11 pass their source-verifiable gates; stage 8 is partial (winterisation not machine-bound; no hard six-exposure cap); stage 12 is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run. Catalog arithmetic: 12,000,000 c new, 28-day lead, no used/lease path, 12 L/h, 100 L tank. Whether relieved water stress repays the capital is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, buffers | Fully functional | none | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | winterisation not bound to a delivered pivot; no 6-exposure cap | source-verified |
| 9 | Interaction with the enterprise | Fully functional | none | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | economic gate unproven | source wiring only |

## Top findings

1. **PIV-F01 Medium** - `winterise_irrigation` auto-completes and posts 6,000 c without binding a delivered pivot machine; the pivot's `winterise_irrigation` capability is not required. `src/farmbench/tools/registry-work-orders.ts#createWinteriseIrrigationWorkOrder`.
2. **PIV-F02 Low** - `inspect_pivot` reads/writes `field.pivotUniformityPct` with no owned-pivot check. `src/farmbench/tools/registry/field-work.ts` (`inspect_pivot`).
3. **PIV-F03 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
4. **PIV-F04 Low** - No hard six-exposure annual cap on cold exposure. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
5. **PIV-F05 Low** - `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.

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
- [stage-09-enterprise-interaction.md](stage-09-enterprise-interaction.md)
- [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
