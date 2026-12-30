# 03 — Committed-seed rerun

**Stage question:** does a `--seed 1` rerun actually reproduce the baseline run?

## Code path

`src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` (lines 245-291):

- `const days = options.days ?? 365;` (line 252)
- for each `null`/`cash_out` baseline row it calls
  `runLifecycleDriver(baseline.driverId, baseline.seed, days)` (lines 260-264)
- compares `measured.navCents`, `measured.finalHash`, `measured.outcome` with the supplied row and pushes a mismatch string for each difference (265-277);
- then recomputes the survivalist NAV per seed via `recomputeHeuristicNavs` (294-333), which defaults to `runLifecycleDriver('survivalist', seed, days)` (line 314);
- fails closed if the heuristic recompute is explicitly disabled (`recomputeSurvivalistNav: null`, lines 308-311) or returns a non-finite value (316-319).

Live callers: `scripts/validity-gates.ts:422` and `:662`, `src/farmbench/validity/publish-gate.ts:107`, `scripts/baseline-emit.ts:71`.

## Probe: does the current engine reproduce the committed seed-1 baselines?

Executed with Bun against the current tree (`runtime-probed`):

```
runLifecycleDriver('null', '1', 365)
  elapsed: 2_301_163 ms (~38 min)
  measured:  { navCents: 4249496,  finalHash: "3ccd631dac95a3d7ab70de36f559d852aeb12a7a1b323965fc6c840bc2130d2d", outcome: "bankrupt" }
  committed: { navCents: 12083605, finalHash: "26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf", outcome: "completed" }
  navMatches: false   hashMatches: false   outcomeMatches: false
```

`COMMITTED_BASELINE_GATE_INPUT` (`src/farmbench/validity/baselines.ts:110-133`) is therefore **stale** for the shipped engine. The strict gate returns `pass: false` with `null:1 evidence mismatch` + `null:1 outcome mismatch` on every release attempt.

The shorter horizon is reproducible, so the failure is fixture drift, not nondeterminism:

```
runLifecycleDriver('null', '1', 5)           -> nav 22_052_086, hash 2e2fe27e1b25b6cb15dcca766a5c51dc2d11eeff472de90a9065b52b2ebe3f8d
the same row recomputed inside the gate      -> identical hash 2e2fe27e1b25b6cb15dcca766a5c51dc2d11eeff472de90a9065b52b2ebe3f8d
```

A second, independent probe in `prompt_results/testing-readiness/noop-subsistence-control-farmer/05-score-floor.md` recorded the same `4_249_496` terminal NAV (bankrupt at day 327).

## Where the stale value comes from

- `COMMITTED_BASELINE_GATE_INPUT` has no `engineVersion`, `engineBuildHash`, `generatedAt` or `days` field, so a reader cannot tell when it was pinned.
- No fast test recomputes the constant: `tests/unit/validity/recompute.test.ts:317-383` runs at `days: 1` with a synthetic seed and an injected heuristic.
- The emitter's default output `docs/reference/committed-baselines.json` (`scripts/baseline-emit.ts:15-21`) does not exist, so there is no committed artifact to regenerate from.
- `lat.md/validity.md` §Performance records that the long-horizon golden was removed because "a full-year replay is impractically slow on the realism grid" — the same cost makes an unpinned sentinel easy to leave stale.

## Verdict for this stage

- **Works:** the rerun is real (dispatches through the public tools via `runLifecycleDriver`), deterministic, and re-derives NAV/hash/outcome from a fresh state.
- **Broken:** the committed fixture no longer reproduces at `--seed 1`/365 days; the gate is correctly fail-closed, which means the release gate is permanently red. `cash_out` and `survivalist` were not re-measured (`not-observed`, ~38 min per full-year run).
- **Fix:** regenerate and pin the fixture from a committed artifact (`bun run baseline-emit --seed 1 --out docs/reference/committed-baselines.json`), load `COMMITTED_BASELINE_GATE_INPUT` from that JSON (or add a `scripts/check-baseline-drift.ts` fast check at a short horizon plus a scheduled full-year re-pin), and record `engineVersion`/`days` so a stale pin is visible rather than silent.

