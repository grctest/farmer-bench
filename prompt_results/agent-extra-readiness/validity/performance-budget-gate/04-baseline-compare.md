# Stage 4 — Baseline compare

**Question.** Does `comparePerformanceProfile` compare p95 against `PERFORMANCE_BASELINE` tolerances?

## Code trace

`src/farmbench/validity/performance.ts#comparePerformanceProfile` (lines 516-533) iterates `profile.samples`, looks up `PERFORMANCE_BASELINE.expectedP95Ms[label]`, computes `limit = ceil(expected * toleranceMultiplier)` (3×), and appends `"<label>: p95 <x>ms > <limit>ms"` for each breach; returns `{pass, failures}`. The baseline is committed at lines 500-513. The profile producer is `runPerformanceProfile` (335-497) and the sampler is `measureProfile` (256-301).

**Live callers of `comparePerformanceProfile`** (repo-wide grep over `src/`, `scripts/`, `tests/`):

- `tests/unit/zz-todo-v3-contracts.test.ts:96` (import), `:279` (`expect(comparePerformanceProfile(profile).pass).toBe(true)` on a synthetic one-sample profile), `:1087` (type-level `expectTypeOf`).
- **No caller in `src/` or `scripts/`.**

**Live callers of `PERFORMANCE_BASELINE`**: only the default parameter of `comparePerformanceProfile` in `performance.ts` — no gate, script, or tool references it.

**Live callers of `runPerformanceProfile`**: none in `src/` or `scripts/`; it is listed in `scripts/unused-exports-baseline.json:251` as an unused export. `summarizeBudgetChecks` is likewise at `:252`.

## Probe (real execution)

`runPerformanceProfile({samples:4, warmupSamples:1})` produced 7 samples and `comparePerformanceProfile(profile)` returned `{"pass":true,"failures":[]}`:

```
scoring_full      p95=1ms    expected=250    limit=750
grid_night_close  p95=1ms    expected=100    limit=300
phase_commit      p95=1ms    expected=500    limit=1500
archive_write     p95=2ms    expected=2000   limit=6000
archive_verify    p95=1ms    expected=2000   limit=6000
manifest_write    p95=1ms    expected=1000   limit=3000
provider_day      p95=12ms   expected=120000 limit=360000
```

The comparison logic itself is correct; it is simply never invoked by production code. `bun run validity:gates -- --self-check` does not print a profile or a baseline comparison at all.

## Broken / missing for an agent

- The entire "committed baseline" contract in `lat.md/validity.md#Performance profile evidence` and `#Calibration and performance` is **advisory/dead code** outside a single passing unit-test assertion. The function works when called directly, but no agent-facing path calls it.
- `scripts/unused-exports-baseline.json` formally classifies `runPerformanceProfile` and `summarizeBudgetChecks` as unused, which is tooling-level confirmation of the dead seam.

## Fix

- Call `runPerformanceProfile` and `comparePerformanceProfile` from `scripts/validity-gates.ts#runSelfCheck` (and from `runCollection` so `--collect` can emit the result), and persist the returned `PerformanceProfile` + compare result as evidence.
- Add a `performance` section to `ValidityEvidence` (`gates.ts:148-161`) and a gate that fails on `comparePerformanceProfile(...).failures`, so the committed baseline actually gates publication.
- Remove the symbols from `scripts/unused-exports-baseline.json` once they have live callers (the unused-exports check is part of `bun run check`).
