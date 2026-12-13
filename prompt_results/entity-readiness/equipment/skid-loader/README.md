# Skid loader (`skid_loader`) - individual-entity readiness audit

- Prompt: `prompts/plan-prompt/equipment-09-skid-loader.md`
- Entity: the single `skid_loader` machine "Skid loader", loader tier T1.
- Evidence base: **source-only** audit of the current tree. No `bun test`, no full check chain, no live model provider, no dispatcher probe (no operator authorisation).
- Fixed frame: ruleset `realism_v1`, 365-day horizon, four phases per day, canonical opening (`buildStartingState`, `src/farmbench/engine/scenario.ts`). No seed drawn.
- Evidence labels: **source-verified**, **committed-artifact** (none), **runtime-probed** (none), **historical** (none used).

## Overall verdict

**Partially functional.**

The construction loop is real: the loader is a T1 catalog machine with `construct`, a 0-day lead, 5 L/h from a 70 L tank, attachments as persisted configured states, loader-bound construct work orders that change structure condition/resale, and `repair_structure` that consumes that completed job and clears linked bin/silo failure (0.25 spoilage step). One Medium gap (attachments are catalog labels with no ownership check) plus the shared cold-exposure/documentation Lows keep it below fully functional, and the economics are not established without a run.

### Technical-support result

Partially supported. Stages 1-4, 6-7, 9-11 pass their source-verifiable gates; stage 5 is functional with a Low capacity-rounding note; stage 8 is partial (no hard six-exposure cap; dead `layUpRequested` branch); stage 12 is **not verifiable**.

### Economic result

**Not established.** No fixed-seed run. Catalog arithmetic: 3,000,000 c new / 1,575,000 c used / 67,500 c lease per month, 0-day lead, 5 L/h, 70 L tank. Whether structure condition preserved by the loader repays the capital is a runtime question.

## Stage matrix

| # | Stage | Verdict | Gates that fail or are unproven | Evidence class |
|---|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | none | source-verified |
| 2 | Work enabled and compatibility | Partially functional | attachment ownership not enforced (Medium) | source-verified |
| 3 | Best/worst field conditions | Fully functional | none (Low: cold multiplier 4, not 2) | source-verified |
| 4 | Settings and calibration | Fully functional | none | source-verified |
| 5 | Operation, capacity, refuelling | Fully functional | none | source-verified |
| 6 | Wear, service and breakdown | Fully functional | none | source-verified |
| 7 | Repair and parts | Fully functional | none | source-verified |
| 8 | Winter lay-up and cold start | Partially functional | no hard 6-exposure cap; `layUpRequested` branch unreachable | source-verified |
| 9 | Interaction with storage/handling | Fully functional | none | source-verified |
| 10 | Resale, auction and NAV | Fully functional | none | source-verified |
| 11 | Failure modes and recovery | Fully functional | none | source-verified |
| 12 | Profit, invariants, repeatability | Not verifiable | economic gate unproven | source wiring only |

## Top findings

1. **SKL-F01 Medium** - `configure_machine` accepts any catalog attachment ID (e.g. `skid_loader_blade`) without requiring it to be an owned, delivered fleet asset; the catalog prices attachments as machines. `src/farmbench/tools/registry/machinery-configure.ts` (attachment resolution).
2. **SKL-F02 Low** - Cold-season wear multiplier is 4, not the prompt's 2. `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`.
3. **SKL-F03 Low** - No hard six-exposure annual cap on cold exposure. `src/farmbench/engine/machinery-system.ts#applyMachineColdExposure`.
4. **SKL-F04 Low** - `applyMachineLayUp` hard-codes `automatic = true`, making its `layUpRequested` branch unreachable. `src/farmbench/engine/machinery-system.ts#applyMachineLayUp`.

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
- [stage-09-storage-handling.md](stage-09-storage-handling.md)
- [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
