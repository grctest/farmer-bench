# 04 — Regression detection

## Contract

- `lat.md/validity.md#Performance profile evidence` says `comparePerformanceProfile` judges p95 against the committed baseline; a label with no committed expected p95 is skipped for optional cases, while every `REQUIRED_PROFILE_LABELS` entry must appear exactly once and carry a baseline entry.
- It also says the profile's grid parity fails on any shard-count mismatch, and that `performanceProfileGate` adds a strict mode where an unlabelled sample fails.
- `lat.md/validity.md#Calibration and performance` says the committed baseline uses `toleranceMultiplier: 3`.

## Code path and live callers

- `src/farmbench/validity/performance.ts#requiredProfileFailures` (`performance.ts:708-731`) enforces exactly-once coverage for `REQUIRED_PROFILE_LABELS`.
- `parityFailuresForSample` (`performance.ts:735-776`) recomputes bit identity and digest identity from observed values/digests rather than trusting the supplied `pass`/`bitIdentical` flags; it also rechecks the expected shard-count set (`1,2,4,8`).
- `comparePerformanceProfile` (`778-796`) computes `limit = ceil(expectedP95Ms * toleranceMultiplier)` and fails when `p95Ms > limit`. `comparePerformanceProfileStrict` (`798-822`) also fails any sample absent from the baseline.
- `performanceProfileGate` (`874-883`) selects default or strict. `scripts/validity-gates.ts#runCollection` (`604`) calls it strict and folds `performanceParity.pass` into `publishable` (`validity-gates.ts:708-713`). `scripts/validity-gates.ts#runSelfCheck` calls it default (`384-386`).

## Regression probes

All comparisons below were executed against in-memory profiles derived from `REQUIRED_PROFILE_LABELS` and `NIGHT_CLOSE_PARITY_SHARD_COUNTS`; no repo fixture was edited.

| Injection | Result |
|---|---|
| All 7 required labels at p95 10 ms, with matching parity values/digests | `pass: true`, no failures |
| `grid_night_close` p95 301 ms (limit 300 ms) | `pass: false` — `grid_night_close: p95 301ms > 300ms` |
| Sharded value changed to 1.26 in one shard entry (digest left equal) | `pass: false` — `parity mismatch at 2 shard(s) (sync 1.25 vs sharded 1.26, ...)` |
| `provider_day` label removed | `pass: false` — `provider_day: required sample missing` |
| Extra unlabelled `live_1m_grid_tick` p95 999 ms | default `pass: true` (skipped as optional); strict `pass: false` — `missing from baseline expectedP95Ms` |
| `scoring_full` p95 751 ms through `performanceProfileGate(..., {strict:true})` | `pass: false`, `strict: true` — `scoring_full: p95 751ms > 750ms` |

The real `runPerformanceProfile({samples: 1, warmupSamples: 0})` output also passed the default comparator with all seven labels present.

## What works

- The comparison is fail-closed on missing required labels, duplicate required labels, p95 over the tolerant limit, and parity value/digest disagreement.
- `parityFailuresForSample` does not trust caller-supplied pass flags; it recomputes them from `syncValue`/`shardedValue` and the digests.
- The strict option does what it claims: unlabelled samples pass the default comparator and fail strict.
- No expected p95 is invented for an unknown label; the baseline is a literal table.

## What is broken or missing

1. **Regression input does not measure realism work (High).** `comparePerformanceProfile` only sees the labels the profile supplies. Because the only grid label is the 1,024-cell synthetic close and the live `tick` measurement lives in `runPerformanceSuite` (not the baseline table), a regression in `applyGridTickToState` or the real 1 m grid Night close does not move any compared baseline. The comparator works; the coverage does not.
2. **Ruleset parity is not a regression input (High).** `runCollection` does not call `checkRulesetParity`, so a regression that changes the projected standard hash would not be flagged by the release gate; only `--self-check` sees it.
3. **No configuration binding (Medium).** The profile has no seed/catalog/ruleset/spatial fields, so the comparison cannot distinguish a genuine speedup from a cheaper configuration (for example realism disabled or a lower cell resolution).
4. **`advisory` flag vs hard failure (Low).** `NightCloseParity.advisory` is `true` in the profile ("bench-only verdict: not a nightly gate"), yet `comparePerformanceProfile` treats a parity mismatch as a hard gate failure. The type comment understates the actual policy.

## Fixes

- Add a live-grid tick / live-night-close label to `PERFORMANCE_BASELINE` and `REQUIRED_PROFILE_LABELS`, and populate it with the existing full-year baseline measurement.
- Include `rulesetParity.pass` and the projected standard hash in the profile/collection pass decision; fail closed when parity is absent.
- Bind the profile to seed, catalog hash, ruleset and spatial config, and have the comparator reject mismatched identity before comparing p95.
- Tighten the `NightCloseParity.advisory` comment (or make the comparator honor it) so policy and documentation agree.

## Status

- Evidence: `docs-verified`, `source-verified`, `runtime-probed` (six comparison probes plus one real minimal profile).
- Outcome: **conditional pass** — the comparator flags injected regressions correctly, but realism-domain regressions and ruleset-parity regressions are not wired into the compared inputs.
