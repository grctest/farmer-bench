# Findings and fixes - advisory-mirage farmer

Ranked by severity. Evidence labels: source-verified, runtime-probed,
committed-artifact, historical. Items are re-derived from current source.

| Id | Severity | Evidence | Finding | Fix |
|---|---|---|---|---|
| F1 | Low | source-verified | `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` is labelled advisory but mutates state: it credits `extendedSystems.power.exportMeterKwh` from a caller-supplied `generatedKwh` (no cash). No public tool calls it today; if one did, settlement would be guarded only by the once key and the live-grid check, not by actual generation. | Derive `generatedKwh` from persisted generation records, or keep the helper private and annotate it `@no-tool-surface`; add a test that `settle_power_export` refuses a meter above recorded generation. |
| F2 | Low | source-verified | `lat.md/spatial-internals.md#Cell kernels` says `sprayDepositCell` is advisory-only with no live engine caller, but `src/farmbench/engine/spatial/grid-tick.ts:1146` calls it on the default grid tick and its damage enters `physicalQuality` (1152-1158). | Correct the lat.md sentence to say the kernel is live but bounded (damage only above 1.5x label, capped at 0.5), or remove the default-path call if unintended. |
| F3 | Info | source-verified | `survivorsAfterDays` and `projectHerdStructure` are documented advisories with only internal read-only projection callers; their docs describe dead surface for agents. | Mark them `@advisory-no-caller` in the source docstrings and in `lat.md/livestock.md`, or expose them only through read-only status tools if useful. |

## What held

- The event response score is data only; incident losses post separately once per deadline, and containment only scales the future loss.
- Standalone power surplus posts no cash; metered export settlement is once-keyed and refuses during a grid outage (runtime: zero exportable kWh, zero credit).
- Survivor/genetics projections are pure; the live genetics read is planning-only.
- The grid summary and sale redirect are read-only and cannot reach settlement.
- Proxy lanes are relative counterfactual deltas in the reference artifact; a lane without its priced seam yields zero and fails its positivity check.
