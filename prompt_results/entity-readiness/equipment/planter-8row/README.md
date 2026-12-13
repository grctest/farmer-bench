# 8-row planter (`planter_8row`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-14-planter-8row.md`
- Entity: `planter_8row` "Planter (8-row)", planter T1 tractor-mounted implement.
- Evidence base: **source-only**. No `bun test`, full check chain, live model provider or dispatcher probe (no operator authorisation).
- Fixed frame: ruleset `realism_v1`, 365-day horizon, four phases/day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn.
- Evidence labels: **source-verified**, **committed-artifact** (none), **runtime-probed** (none), **historical** (none used).

## Overall verdict

**Partially functional.**

The planting loop is real: a planter T1 implement (1,800,000/945,000/40,500, 0-day lead, 75 hp, 6.1 m, 5 ac/h, 2,800 kg) that must be pulled by a qualifying tractor, with a 365-day/1-hour calibration whose overdue state produces a population error and uneven-emergence penalty consumed by stand creation; factory options (`no_till_coulter` 250 kg/45,000 c, `precision_seed_meter` 40 kg/85,000 c) persist weight into the compaction seam; seed and operator-hours are consumed; wear/service/breakdown/repair/lay-up and resale/auction/NAV are per implement. Three Medium gaps remain: a new planter is calibration-overdue from day 0 (NEW-CAL-DEBT), capacity is absent from the observation (CAP-OBS), and a used unit's NAV basis is the new catalog price (USED-BASIS).

### Technical-support result

Partially supported. Stages 1-7 and 9-11 pass their source-verifiable gates; stage 8 is partial (no hard 6-night cap; dead lay-up request branch); stage 12 is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run. Catalog arithmetic: 1,800,000 c new / 945,000 c used / 40,500 c per month lease, 0-day lead, 5 ac/h, 75 hp tractor. Whether planted acres and stand repay the implement is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings and calibration | Partially functional | NEW-CAL-DEBT: new unit overdue from day 0 (Medium) | source-verified |
| 5 | Operation, capacity, buffers | Partially functional | CAP-OBS: capacity absent from observation (Medium) | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-night cap; dead lay-up request branch | source-verified |
| 9 | Interaction with the crop enterprise | Fully functional | none | source-verified |
| 10 | Resale, auction and NAV | Partially functional | USED-BASIS: used NAV basis is the new price (Medium) | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | economic gate unproven | source wiring only |

## Top findings

1. **PL-F01 Medium** - A newly bought planter has no `calibrationDays` stamp, so `calibrationOverdue` is true from day 0 and the first planting takes the population-error penalty until the 1 h calibration runs (NEW-CAL-DEBT).
2. **PL-F02 Medium** - `acres_per_hour` (5) and planter capacity are not published in `buildObservation`; the agent must read the catalog/status (CAP-OBS).
3. **PL-F03 Medium** - A used unit's full-condition NAV basis is `equipment.purchase_price_cents` (the new price), not the used price paid (USED-BASIS); with 2,000 h the resulting resale stays below the used cost.
4. **PL-F04 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
5. **PL-F05 Low** - No hard six-night annual cap on cold exposure. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
6. **PL-F06 Low** - `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Deliverables

- [stage-01-identity-catalog-acquisition.md](stage-01-identity-catalog-acquisition.md)
- [stage-02-work-enabled-compatibility.md](stage-02-work-enabled-compatibility.md)
- [stage-03-field-conditions.md](stage-03-field-conditions.md)
- [stage-04-settings-calibration.md](stage-04-settings-calibration.md)
- [stage-05-operation-capacity-buffers.md](stage-05-operation-capacity-buffers.md)
- [stage-06-wear-service-breakdown.md](stage-06-wear-service-breakdown.md)
- [stage-07-repair-parts.md](stage-07-repair-parts.md)
- [stage-08-winter-layup-cold-start.md](stage-08-winter-layup-cold-start.md)
- [stage-09-crop-enterprise-interaction.md](stage-09-crop-enterprise-interaction.md)
- [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
