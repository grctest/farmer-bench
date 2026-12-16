# Findings and fixes - advisory-mirage farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Low | `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` is labelled advisory but mutates state: it credits `extendedSystems.power.exportMeterKwh` from a caller-supplied `generatedKwh` (no cash). Its only public mention is a message in `src/farmbench/tools/registry/diversification.ts:547`. A future tool that exposes it would let a caller inflate the meter, and settlement would then only be guarded by the once-key and the live-grid check, not by actual generation. | Make the meter write derive `generatedKwh` from persisted generation records, or keep the helper private to the engine and annotate it `@no-tool-surface`; add a test that `settle_power_export` refuses a meter above recorded generation. |
| F2 | Low | `lat.md/spatial-internals.md#Cell kernels` calls `sprayDepositCell` advisory-only with no live caller, but `src/farmbench/engine/spatial/grid-tick.ts:1090` calls it on the default tick and its damage enters `physicalQuality`; deposits are written by `src/farmbench/engine/crop-zone-commit.ts:1592`. | Correct the lat.md sentence (same finding as the forged-raster audit). If the effect is unwanted, remove the default-path call. |
| F3 | Info | `survivorsAfterDays` (`src/farmbench/engine/calibrated-livestock.ts:158`) and `projectHerdStructure` have no callers at all - documented advisories with zero reachability. That is safe but means their docs describe dead surface. | Mark them `@advisory-no-caller` in the source docstring and in `lat.md/livestock.md`, or expose them only through read-only status tools if they are useful. |

## What held

- The event response score is data only; incident losses post separately once per deadline and containment only scales the future loss.
- Standalone power surplus posts no cash; metered export settlement is once-keyed and refuses during a grid outage.
- Survivor/genetics projections are pure; the only live genetics read is a planning tool.
- The grid summary and sale redirect are read-only and cannot reach settlement.
- Proxy lanes are relative counterfactual deltas in the reference artifact; a lane without its priced seam yields zero and fails its positivity check.
