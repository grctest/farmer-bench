# Stage 3 - Development gate

Question: do `vernalizationProgress` and `vernalizationSatisfied` actually block jointing and heading rather than only annotating the stand?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Progress function | Yes, clamped hours/requirement | `src/farmbench/engine/phenology.ts:979-992` | source-verified |
| Satisfied predicate | Yes, progress >= 1 | `src/farmbench/engine/phenology.ts:1001-1008` | source-verified |
| GDD scaled by chilling | Yes, `thermalGdd * vernalized * ...` | `src/farmbench/engine/phenology.ts:1064-1101` | source-verified |
| Stage clamped when unsatisfied | Yes, to `vegetative` | `src/farmbench/engine/phenology.ts:588-613` | source-verified |
| Blocked stages | flowering, grain_fill, mature | `src/farmbench/engine/phenology.ts:603-611` | source-verified |
| Gate applies only when the stand flag is set | Yes, `vernalizationIncluded === true` | `src/farmbench/engine/phenology.ts:604` | source-verified |
| Harvest requires mature | Yes | `src/farmbench/tools/registry-work-order-harvest.ts:270-289` | source-verified |
| Unsatisfied winter marks the stand failed | **No**; only drought/heat-dome set `failed` | `src/farmbench/engine/agronomy.ts:1895-1929` | source-verified |
| GDD still accrues while stalled | Yes, at the scaled rate | `src/farmbench/engine/phenology.ts:660` | source-verified |

## Per-stage trace

- **Tool / schema:** automatic; the gate is inside the crop tick.
- **Registration / availability:** agronomy system.
- **Handler:** `advanceCropStandTick` (`phenology.ts:616-699`) calling `stageForStandGdd` (`:588`).
- **Engine mutation:** `stage`, `gddAccrued`, `vernalizationHours`.
- **Scheduler / Night caller:** agronomy Night tick (`agronomy.ts:1989-2003`).
- **Persisted state / invariants:** stage enum includes `failed` (`phenology.ts:98-114`).
- **Observation / alert:** field status stage and vernalization readout.
- **Ledger / NAV:** stand valuation returns 0 only for `failed` (`src/farmbench/engine/crop-valuation.ts:48`), so a stalled vegetative stand still carries book value.
- **Source symbol:** `stageForStandGdd` (`phenology.ts:588`), `effectiveGddForDay` (`phenology.ts:1064`).
- **Evidence class:** source-verified.

## What works

The gate is real, not decorative: it clamps the stage, scales GDD, and the harvest tool refuses anything that is not `mature` (or in an allowed forage/flower window). A warm winter therefore cannot silently produce a mature grain crop.

## What is broken or missing

1. **A stalled stand is never marked failed.** The stand sits at `vegetative` with growing `gddAccrued` and non-zero book value; only drought or a heat dome set `failed` (`agronomy.ts:1895-1929`). Nothing tells the agent the winter has failed other than the progress readout, and the stand occupies the field until it acts.
2. **The gate trusts the stand flag, not the catalog.** If a stand is created without `vernalizationIncluded` (e.g. a zoned or legacy planting path), a vernalizing crop bypasses the gate entirely (`phenology.ts:604`).
3. **The requirement is fixed at 600** even when the catalog crop declares a different chilling requirement (`phenology.ts:595`).

## Fixes

- Mark a stand `failed` (with `deathCause: 'vernalization'`) when a vernalizing crop reaches its flowering GDD fraction with unsatisfied chilling at the end of a winter window, or at least surface a high-severity alert with `terminate_crop`/replant guidance.
- Derive `vernalizationIncluded` and the requirement from the catalog at stand creation and at the gate, not from a caller-provided stand flag.
