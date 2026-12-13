# Verification

Source spot-checks performed for this audit, and what was deliberately not run.

## Environment

- Batch rules (`prompt_results/_rerun/RULES.md`): workspace-only, unattended, source-only.
  No permission requests were made and no files outside this target folder were written
  (apart from the `DONE` line in `_rerun/completed.log`).
- No I/O errors (EIO) were encountered on the paths read.

## Not re-probed (runtime)

- No game run, dispatcher probe or live model provider was invoked. Every behavioral
  statement is read from source. The yearly decay figure (0.999^365) is arithmetic over the
  published per-night factor, not a run.

## Source checks that ground the findings

| Claim | Verified at |
| --- | --- |
| Uplift model and cap | `soil-grading.ts#compactionUplift` |
| Wet base uses live WFPS | `crop-operations.ts#compactionAfterPass` (`dynamicWaterFilledPoreSpace`) |
| Planting writes compaction with stamped weight | `crop-completion.ts#applyPlantCompletion` (`machinePhysicsForOrder`, `compactionAfterPass`) |
| Whole-field till writes compaction | `crop-operations.ts` (till case: `wetBase`, `uplift`, `compactionRetention`) |
| Zoned till omits compaction | `scheduler/zone-commit.ts#applyProportionalFieldEffect` |
| Static saturation in stone pick/mulch | `crop-operations.ts` (`saturation > 0.85`) |
| Trafficability ignores compaction | `soil.ts#soilTrafficabilityReason` |
| Scalar infiltration ignores compaction | `soil.ts#updateSoilWithFlux` vs `spatial/kernels.ts#waterCellTick` |
| Nightly relief | `agronomy.ts` (`× 0.999` at Night, below denitrification onset) |
| Yield factor floor | `soil-grading.ts#compactionYieldFactor` (`max(0.75, ...)`) |
| Same value read everywhere | `crop-completion-harvest.ts` (settlement), `observe-views.ts#harvestExplainView`, `agronomy.ts`, `spatial/grid-tick.ts` |
| Deep rip binds to a work order | `registry-work-orders.ts` (`deep_till` settings bounds), `crop-operations.ts` (`deepRelief`, `deepCompaction`, `rootingDepthCm`) |
| Forced work priced | `machinery.ts` (`FORCED_WORK_WEAR_MULTIPLIER`, `FORCED_WORK_FUEL_UPLIFT`) |
| Dead helper | `soil.ts#compactionFactor` (no caller) |
| Paired lenses | `runner/lifecycle-drivers-environmental.ts#PAIRED_ENVIRONMENTAL_LENSES`, `#ENVIRONMENTAL_LENSES` (`compaction_stone`) |

## Prompt-note reconciliation

- "The suspected dead compaction helper and divergent yield-factor reader are resolved;
  persisted compaction is live" - the yield reader is unified (reproduced). A separate exported
  helper `soil.ts#compactionFactor` still has no caller (L1).
- "Operation-time uplift still uses static saturation instead of live WFPS" - **partly
  stale**: till/plant use live WFPS; stone pick and mulch still use static saturation (C3).
- "No paired lens exists" - **partly stale**: a `compaction_stone` environmental lens exists
  but is not compaction-only, and no paired compaction lens exists (L4).

## Limitations

- Line numbers can drift between commits; findings name symbols as well as files.
- No profit figure is claimed; the 365-day outcome is inferred from factors, thresholds and gates.
