# Stage 8 — Evidence and settlement

## Intended contract

The persona must determine whether a fixed-seed 365-day year produces observable evidence that **both** release paths agree, or whether one path is advisory. `lat.md/validity-evidence.md#Automated evidence assembly:43-47` says evidence is collected and pinned, not asserted; `lat.md/season-workflows.md#Reports:31-35` says reports carry validity evidence.

## What works

- The season itself is deterministic and observable: `bun src/farmbench/cli.ts run --seed 1` produced `steps: 1460` (four phases × 365 days), `navCents: 21175513`, `finalHash: 718082a3…`; `smoke --seed 1` produced 4 phase advances and a state hash. `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` / `#TICKS_PER_CROP_YEAR` and `src/farmbench/engine/tick.ts#runTick` back this.
- The calibration CLI produces a reviewable artifact with both verdict fields: `--report-only` JSON includes `summary`, `sourceRegister`, `provisional`, `acceptance`, `acceptanceGate`, `evidence`, `deviationReviews`, and `blockers`.

## What is broken or missing for an AI agent

- **The 365-day run carries no calibration release evidence.** The run result exposes seed, steps, finalHash and navCents only; `buildObservation` has no calibration field (Stage 1 probe); `src/farmbench/season/reports.ts:265-266` explicitly notes "Calibration runs feed V8 separately via `calibration:report --evidence-out`" — i.e., the season report does not carry it. The seed-1 year and the release verdict are disjoint artifacts, so no year can be shown to have "both paths agree."
- **V8 evidence is band-only, so the persisted publication evidence records one path as advisory.** Probe: emitting `--evidence-out` and feeding it to `parseCalibrationEvidence` yields 88 metrics and `V8.pass:true` while the registry blocks with 497 blockers. `src/farmbench/validity/gates.ts#evaluateCalibration:437-459` only checks `withinBand`/`waived`; it has no registry input.
- The band observations themselves are engine-model outputs (`scripts/calibration-report.ts#buildDefaultCalibrationObservations:292-296`), cached in a module-level `OBSERVATION_CACHE` (line 108) and independent of the seed-1 run state, so neither path is settled against the year actually played.
- Machine-calibration helpers named in `lat.md/engine-support.md#Rules and calibration:41` are advisory in the current tree: `src/farmbench/engine/calibration.ts` opens with `// @intentional-unwired: calibration helpers are used by report/test consumers only, never a live tick.` `#calibrationAdjustmentCents:7` and `#calibrationDue:66` have no live caller outside barrel exports; `#calibrationFuelUpliftPct:258` is consumed by `machinery-system.ts` but the priced adjustment helper is not.

## How to fix

1. Persist a `calibrationRelease` record (registry verdict, band verdict, agreement, seed, catalogHash, stateHash) into the run/season artifact at the point `runRunCommand` finalizes a run, and include it in `collectSeasonEvidence`.
2. Emit both paths into `--evidence-out` and make V8 require `agreement.ok`, so published evidence can no longer be band-only.
3. Wire or remove the advisory helpers: call `calibrationAdjustmentCents` from the machinery settlement path that currently applies calibration factors, and either call `calibrationDue` in `get_machine_status`/`calibrate_equipment` or delete it from the public barrel so docs stop implying live pricing.
