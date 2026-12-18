# Stage 3 - Committed-seed rerun

## Contract (docs)

`lat.md/validity-evidence.md#Baselines` (line 11): `runOperatorBaselines` runs the baseline
operators, `evaluateRecomputedBaselineReleaseGate` independently recomputes supplied evidence, and
the committed artifact is reproducibility evidence. The prompt's persona reruns the baseline from
a committed seed (`--seed 1`) and does not trust supplied figures.

## What the code does

`src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` (lines 245-291) is a
real rerun:

- for each `null`/`cash_out` baseline row it calls
  `runLifecycleDriver(baseline.driverId, baseline.seed, days)` (lines 255-264), where `days`
  defaults to `365` (line 252);
- it unions the baseline seeds with the `survivalistNavBySeed` keys (line 254) and reruns the
  heuristic per seed (`recomputeHeuristicNavs`, lines 294-333), via
  `runLifecycleDriver('survivalist', seed, days)` or the injected
  `recomputeSurvivalistNav` (lines 308-315);
- the same `runLifecycleDriver` entry point generated the committed values:
  `scripts/baseline-emit.ts` calls `runOperatorBaselines` (lines 43-49) and
  `runLifecycleDriver('survivalist', ...)` (line 50), and
  `src/farmbench/validity/baselines.ts#runOperatorBaselines` (lines 31-50) is a thin loop over
  the same function.

The driver paths are deterministic: every stochastic draw is addressed by seed, stream, day,
phase and index (`lat.md/simulation.md#Determinism`; `src/farmbench/core/rng.ts#uniform`), and
`null` runs `runPhaseLoop` with no chores
(`src/farmbench/runner/lifecycle-drivers.ts#runLifecycleDriver`, lines 906-909, 1635-1735).

## Verdict

**Wiring works; the committed data cannot pass.** The rerun is live and uses the same entry
points as the generator, but `COMMITTED_BASELINE_GATE_INPUT` is internally inconsistent:

- `survivalistNavBySeed['1']` = **15,075,711c** (`baselines.ts`, line 132)
- `cash_out` baseline NAV = **17,243,161c** (`baselines.ts`, line 126)
- `evaluateBaselineReleaseGate` fails whenever `heuristicNav <= baseline.navCents`
  (lines 226-230): 15,075,711 <= 17,243,161, a shortfall of **2,167,450c**.

So `evaluateRecomputedBaselineReleaseGate(COMMITTED_BASELINE_GATE_INPUT)` cannot return
`pass: true`:

- if the rerun reproduces the committed heuristic NAV, beatability fails against `cash_out`;
- if the rerun measures anything else, the heuristic mismatch check (lines 320-329) fails;
- if the rerun reproduces a different operator NAV or hash, the evidence mismatch (lines
  265-277) fails.

The same contradiction appears in the driver-band contract: the paired check
`cash-out-below-survivalist` (`src/farmbench/runner/lifecycle-drivers.ts`, lines 738-753) expects
`cash_out < survivalist`, the opposite of the committed numbers. Corroborating staleness: at the
committed seed-1 opening NAV of 35,110,638c (`docs/reference/scripted-year-baseline.json`), the
committed `null` NAV (12,083,605c) is 0.34x and the `survivalist` NAV is 0.43x, both below their
published band floors of 0.5 (`DRIVER_BANDS`, lines 304-309 and 338-343).

Live-caller chain: `COMMITTED_BASELINE_GATE_INPUT` ->
`evaluateRecomputedBaselineReleaseGate` -> `evaluateBaselineReleaseGate` ->
`scripts/validity-gates.ts#runSelfCheck` (line 407) and `#runCollection` (line 646) ->
`scripts/release.ts#RELEASE_COMMANDS` validity step (`--baseline committed`, lines 140-157) ->
`runReleaseWorkflow` stops on the nonzero exit (lines 291-303).

## Findings

- **H1** (High): committed baseline input contradicts its own beatability rule, so the release
  baseline gate is guaranteed to fail.
- **M4** (Medium): the rerun horizon is the literal `365` (line 252) instead of the clock
  contract (`DAYS_PER_CROP_YEAR`), so a calendar change would desync the rerun from V5.
- **L5** (Low): `compareBaselines` is named in the baselines doc but has no caller.
- **L6** (Low): `scripts/baseline-emit.ts` is not wired into `package.json` and no
  `docs/reference/committed-baselines.json` is committed, so there is no reviewable artifact to
  regenerate the values from.

No probe was run: the minimal probe is three full 365-day dispatcher runs
(`null`, `cash_out`, `survivalist`), which the operator compute constraint excludes. The
arithmetic above is the static equivalent.

## Fix

Regenerate with `bun scripts/baseline-emit.ts` after wiring it as a script, then either
(a) commit the real values if `survivalist > cash_out` holds, or (b) if it does not, change
`evaluateBaselineReleaseGate` to compare against the strongest supplied baseline and publish that
rule, plus update `DRIVER_BANDS`/the paired check so the two contracts agree. Add a unit test that
runs the gate over `COMMITTED_BASELINE_GATE_INPUT`'s *shape* with injected recompute functions, so
the internal contradiction cannot return unnoticed.
