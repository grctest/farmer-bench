# Lifecycle driver and band readiness audit

**Current verdict (after implementation): all originally flagged findings are enforced in the current tree.** `LIFECYCLE_DRIVERS` and `DRIVER_BANDS` are 1:1 at 25 ids; `evaluateDriverBands` evaluates every shipped band; the scripted path tolerates `FROST_RISK` and populates `driverCallTrace`; `driverRealismReport` has a live nightly-harness caller and validates the raw opening NAV; and the `lat.md` counts are current. See the *Implementation status* section at the bottom and [verification.md](verification.md).

Narrow systems audit of the declared lifecycle drivers, NAV bands, coverage guard, paired checks, scripted driver parity, seed sets and trace/evidence seam.

Design references read: `README.md`, `lat.md/runner-scripts.md#Lifecycle drivers`, `lat.md/runner-scripts.md#Scripted farm driver`, `lat.md/validity.md#Calibration and performance`, `lat.md/validity-evidence.md#Counterfactual lens harness`, and `lat.md/scoring.md#Rankability and validity gates`.

## Documents

- [Stage 01 — Driver inventory](stage-01-driver-inventory.md)
- [Stage 02 — Band inventory](stage-02-band-inventory.md)
- [Stage 03 — Coverage guard](stage-03-coverage-guard.md)
- [Stage 04 — Band semantics](stage-04-band-semantics.md)
- [Stage 05 — Evaluation](stage-05-evaluation.md)
- [Stage 06 — Paired checks](stage-06-paired-checks.md)
- [Stage 07 — Non-scoring control](stage-07-non-scoring-control.md)
- [Stage 08 — Realism and trace](stage-08-realism-and-trace.md)
- [Stage 09 — Scripted farm path](stage-09-scripted-farm-path.md)
- [Stage 10 — Seed sets](stage-10-seed-sets.md)
- [Stage 11 — Evidence](stage-11-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Result at a glance

- The declared guard is live and throws, but the shipped registry is currently inconsistent: `LIFECYCLE_DRIVERS` has **25** ids while `DRIVER_BANDS` has **24**, leaving `protected_cultivation_year` without a band. `assertDriverBandCoverage()` therefore throws and `evaluateDriverBands()` cannot run at all.
- `evaluateDriverBands()` does not evaluate every driver band even once coverage is repaired; it only checks `crops_only`, `survivalist`, `greedy_leveraged` and the three paired relations.
- The scripted path's dry-and-deliver precondition and `invokeDirectTool` shared guard core are present; trace population is incomplete for the scripted survivalist family and `driverRealismReport` has no live caller.

## Implementation status (current tree)

- **F1 (critical) — Implemented and verified.** `DRIVER_BANDS` now includes a provisional `protected_cultivation_year` band; `assertDriverBandCoverage()` returns `25 drivers / 25 bands` with no missing, extra or duplicate ids. Band coverage no longer blocks evaluation.
- **F2 (high) — Implemented and verified.** `evaluateDriverBands` iterates every shipped `DRIVER_BANDS` entry with a sampled result and emits a `driver-band-<id>` check with ratio evidence, so no band can be silently skipped.
- **F3a (high) — Implemented and verified.** The scripted planting path tolerates `FROST_RISK` like the other closed weather windows; a fixed-seed run no longer aborts at planting.
- **F3b (medium) — Implemented and verified.** Scripted branches now populate `driverCallTrace` through a `ScriptedRunOptions.onToolCall` observer, so `driverRealismReport` reports real probe counts for scripted and farm-year drivers.
- **F4 (medium) — Implemented and verified.** The nightly harness calls `driverRealismReport` for each driver sample and records it on `DriverSample.realism`.
- **F5 (medium) — Already fixed and verified.** The difficulty behavior is live on the `createRun` path via `weightCatalogEventsForDifficulty`; `applyDifficultyToCatalog` is the tested public wrapper.
- **F6 (low) and F7 (low) — Implemented and verified.** `driverRealismReport` validates the raw opening NAV, and the `lat.md` counts now read 25 ids/25 bands.

All stages originally flagged in this folder are enforced in the current tree. See [verification.md](verification.md) for the exact commands and results.
