# Combine (used class 7) (`combine_class7`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-05-combine-class7.md`
- Entity: the single `combine_class7` machine "Combine (used class 7)", combine tier T1.
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run (no operator authorisation).
- Fixed frame recorded: ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn because no run was executed; every numeric result below is arithmetic over catalog constants or a source trace, not a simulation outcome.
- Evidence labels used: **source-verified** (read in current source), **committed-artifact** (checked-in catalog/data), **runtime-probed** (none), **historical** (prior audit text only).

## Overall verdict

**Partially functional -> Partially functional** (verdict unchanged by the enhancement pass).

Every class-7-combine loop that the prompt asks about is present in current source and wired into a live caller: catalog identity, acquisition (new/used/lease with lead time), header matching, combine setting windows and rotor/cracked-grain loss into graded lots, weather wear, fuel draw, service/breakdown, repair downtime, lay-up, cold exposure, unload into a bin, sale/auction and machinery NAV. The original two defects and several drifts keep it below fully functional: the combine grain tank is not reconciled when an onboard lot leaves inventory by a sale/haul path other than `unload_grain`, and the grain tank level/capacity is not published by `get_machinery_status`; the enhancement pass adds NEW-01 (a partial unload leaves a permanent stale tank). The economic gate (repeatable 365-day profitability) is not established without an authorised fixed-seed run.

**Enhancement pass**: 5 original findings confirmed, 0 corrected, 0 invalidated, 1 new (**NEW-01 High** - a partial `unload_grain` request moves the whole lot but decrements only the requested bushels, leaving a permanent stale grain tank). Catalog values, starting-fleet values and the shared cold-exposure/cold-wear paths were re-derived from current source; economic viability remains not established (runtime not re-probed).

### Technical-support result

Partially supported. Stages 1-11 pass their source-verifiable gates with the caveats recorded per stage; stage 12 (profit, invariants, repeatability) is source-verified in wiring only and its Repeatable & economical gate is **not verifiable** without a run. No harness fault was found in the traced paths.

### Economic result

**Not established.** No fixed-seed 365-day run was executed, so neither profitability nor loss is claimed. Catalog arithmetic (source-verified constants) shows the stakes: the used unit costs 4,987,500 c up front (or 213,750 c/month lease), burns 32 L/h, and resells from a 5,500,000 c starting anchor at condition 60 with a 25% sale haircut plus a 3% auction commission and 15,000 c transport. Whether a harvest year clears that is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none (Low: `validateMachine` is private) | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold wear multiplier is 4, not the prompt's 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, refuelling | Partially functional | grain tank level not published | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | "at most 6 exposures" is not implemented as a cap | source-verified |
| 9 | Interaction with storage/handling | Partially functional | grain tank desync when a lot leaves by sale/haul | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none (grain tank is the observability gap) | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | Repeatable & economical gate unproven | source-verified wiring only |

## Top findings

Enhancement pass added: **NEW-01 High** - a partial `unload_grain` request binds the whole lot to the bin but decrements the tank by only the requested bushels, leaving a stale tank that can never be cleared (`src/farmbench/tools/registry/machinery-logistics.ts:702-725`).

1. **C7-F01 Medium** - The combine grain tank (`grainTankBu`) is only decremented by `unload_grain`; a harvest lot sold or hauled directly leaves the tank full and blocks the next harvest. `src/farmbench/tools/registry/machinery-logistics.ts:724`, `src/farmbench/engine/crop-completion-harvest.ts:1586`.
2. **C7-F02 Medium** - `get_machinery_status` does not publish grain tank level or capacity; a full tank is disclosed only at the `GRAIN_TANK_FULL` refusal. `src/farmbench/tools/registry/machinery.ts:685-812`.
3. **C7-F03 Low** - Cold-season wear uses `COLD_WEAR_MULTIPLIER = 4`, not the prompt's "wearFactor 2"; the prompt text drifts from source. `src/farmbench/engine/machinery.ts:181`, `src/farmbench/engine/machinery-system.ts:449-451`.
4. **C7-F04 Low** - Cold exposure is a decaying per-night loss with no hard 6-exposure annual cap; the prompt's "at most 6 exposures a year" is not enforced. `src/farmbench/engine/machinery-system.ts:2574-2593`.
5. **C7-F05 Low** - `validateMachine` is a private function, not an exported symbol as the prompt cites. `src/farmbench/catalog/equipment.ts:227`.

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
