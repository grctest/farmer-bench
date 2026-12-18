# Stage 6 - Baseline gate

The prompt asks: is baseline regression evidence evaluated, and does it feed the V1-V9 decision via `evaluateValidityGates`? `lat.md/validity-evidence.md:7-13` says `evaluateBaselineReleaseGate` blocks release on regression and that supplied evidence is independently recomputed.

## What the loop expects

`evaluateNightly` (`src/farmbench/validity/gates.ts:644-668`) checks `nightly.baselinePass === true`. The documented guarantee (`lat.md/validity.md:9-11`) is that V11 fails closed on "a failing baseline gate". For that to be true, the M9-12 baseline gate result must be assigned into the nightly evidence that V11 evaluates.

## What works

- **The baseline gate is real and committed.** `COMMITTED_BASELINE_GATE_INPUT` (`src/farmbench/validity/baselines.ts:110-133`) pins operator baseline NAVs and final hashes for `null` and `cash_out` plus a `survivalist` NAV on seed 1. `evaluateRecomputedBaselineReleaseGate` (`:245-291`) re-runs each driver for 365 days, compares NAV/hash/outcome with the committed evidence, re-runs `survivalist`, and tolerates at most one cent (`HEURISTIC_NAV_TOLERANCE_CENTS`, `:104`). Supplied numbers are treated as claims to verify, not truth.
- **It is evaluated on the release path.** `RELEASE_COMMANDS` passes `--baseline committed` to the `validity-gates --collect` step (`scripts/release.ts:140-157`), and `runCollection` evaluates it with the committed input (`scripts/validity-gates.ts:632-653`), appends `baselineGate` to the output (`:700`), and exits nonzero when it fails (`:707`). `--self-check --baseline` does the same (`:406-408, 424-429`).
- **It is the only 365-day regression check in the repo.** These three drivers run a full year, unlike the nightly's one-day samples.

## What is broken or missing

- **F-02 (High) - it does not feed V11.** Nothing maps `BaselineReleaseGate.pass` into `ValidityEvidence['nightly'].baselinePass`. The only producer of `baselinePass` is `collectVerifiedNightlyEvidence` (`src/farmbench/validity/evidence.ts:277-292`), which computes it from the same nightly report:
  `!report.blocked && report.examples >= NIGHTLY_EXAMPLE_COUNT && ... every driver deterministic and inBand`.
  Because `runReleaseNightlyHarness` already throws below the minimum counts and `blocked` already includes every one of those failure classes, this expression is effectively `!blocked`: the "baseline" pass is a restatement of the report, not a comparison with any baseline. The released baseline gate is a separate value in a separate artifact, and V11 never sees it.
- **The baseline is narrow.** Three driver rows on seed 1 (`null`, `cash_out`, `survivalist`), evaluated at 365 days. It cannot catch a regression in the other 19 drivers, in the nightly's day drivers, or in a different seed. It is a real gate but a thin one.
- **F-07 (Medium) - the nightly's own driver check is much weaker than this gate.** `driverWithinBand` (`src/farmbench/runner/lifecycle-drivers.ts:437-455`) compares against `DRIVER_BANDS` (`:297-434`), whose entries are terminal/opening NAV ratios with `basis: 'provisional-interim'` - mostly 0.3 to 3.0 (0.5 to 1.5 for `null`/`noop_loop`). A 60% NAV collapse on most day drivers is "in band". The baseline gate's exact NAV/hash comparison exists, but only for three drivers and not inside V11.

## How to fix

1. Thread the baseline gate result into the nightly evidence: evaluate `evaluateRecomputedBaselineReleaseGate` in `collectVerifiedNightlyEvidence` (or pass its `pass` into `nightlyEvidenceFrom`) and set `baselinePass` from it, with the same verifier recomputation in `evaluateNightly`.
2. Expand `COMMITTED_BASELINE_GATE_INPUT` to cover every day-granularity driver at a short horizon (and the year drivers at 365 days), or give `DRIVER_BANDS` committed per-driver NAV expectations so `inBand` is a real regression check.
3. Re-document `lat.md/validity.md:11` and `lat.md/validity-evidence.md:11` once the linkage exists; today the first is false and the second describes a gate that is not connected to V11.
