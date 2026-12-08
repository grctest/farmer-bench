# Combine (class 9) (`combine_class9`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-06-combine-class9.md`
- Entity: the single `combine_class9` machine "Combine (class 9)", combine tier T2.
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, and no dispatcher probe were run (no operator authorisation).
- Fixed frame recorded: ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed was drawn because no run was executed.
- Evidence labels used: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

**Partially functional -> Partially functional** (verdict unchanged by the enhancement pass).

The class-9 combine shares the same machinery loops as the class-7 unit and they are wired: catalog identity, acquisition (new/used/lease, 35-day new lead, absent from the starting fleet), header matching, combine settings and loss, wear/fuel/service/breakdown/repair, lay-up/cold, unload, sale/auction and NAV. Its distinct properties are real: a T2 tier that requires an `equipment_training` certificate before purchase, a 35-day new lead that cannot be bypassed, a 700 L tank at 45 L/h, and a 420 bu grain tank. The same two Medium defects as the class-7 unit (grain-tank reconciliation and grain-tank observability) apply, the enhancement pass adds the shared High NEW-01 partial-unload defect, and the economic gate is not established without an authorised run.

**Enhancement pass**: 5 original findings confirmed, 0 corrected, 0 invalidated, 1 new (**NEW-01 High** - a partial `unload_grain` request moves the whole lot but decrements only the requested bushels, leaving a permanent stale grain tank; on a 420 bu tank it effectively bricks the machine). T2 certification, the 35-day lead, the 700 L tank and the absent-from-fleet fact were re-derived from current source; economic viability remains not established (runtime not re-probed).

### Technical-support result

Partially supported. Stages 1-11 pass their source-verifiable gates with the class-9-specific caveats (T2 certification prerequisite, 35-day lead, absent from fleet); stage 12 is source-verified wiring only and its Repeatable & economical gate is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run was executed. Catalog arithmetic: 24,000,000 c new / 12,600,000 c used / 540,000 c per month lease, 45 L/h, 420 bu, 35-day lead. The 35-day lead and 45 L/h burn materially affect whether a single harvest year clears the purchase, but that is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | Reachable needs `equipment_training` for T2 | source-verified |
| 2 | Work enabled and compatibility | Fully functional | none | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4 vs prompt 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, refuelling | Partially functional | grain tank level not published | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none (35-day replacement lead worsens downtime) | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | "at most 6 exposures" not implemented as a cap | source-verified |
| 9 | Interaction with storage/handling | Partially functional | grain tank desync when a lot leaves by sale/haul | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none (late-order `LEAD_TIME_EXCEEDS_HORIZON`) | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | Repeatable & economical gate unproven | source-verified wiring only |

## Top findings

Enhancement pass added: **NEW-01 High** - a partial `unload_grain` request binds the whole lot to the bin but decrements the tank by only the requested bushels, leaving a stale tank that can never be cleared (`src/farmbench/tools/registry/machinery-logistics.ts:702-725`).

1. **C9-F01 Medium** - Grain tank is not reconciled when an onboard lot leaves by a non-unload path; the class-9 tank is 420 bu so a stale tank blocks more work. `src/farmbench/engine/crop-completion-harvest.ts:1586`, `src/farmbench/tools/registry/machinery-logistics.ts:724`.
2. **C9-F02 Medium** - `get_machinery_status` does not publish grain tank level/capacity. `src/farmbench/tools/registry/machinery.ts:685-812`.
3. **C9-F03 Low** - T2 acquisition requires an `equipment_training` certificate; the prompt lists it only as a generic "certification" prerequisite. `src/farmbench/engine/equipment-acquisition.ts:38-50`, `src/farmbench/tools/registry/machinery.ts:842-854`.
4. **C9-F04 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts:181`.
5. **C9-F05 Low** - No hard 6-exposure annual cap on cold exposure. `src/farmbench/engine/machinery-system.ts:2574-2593`.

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
