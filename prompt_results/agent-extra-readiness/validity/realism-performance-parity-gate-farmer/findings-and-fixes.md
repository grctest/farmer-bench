# Findings and fixes — realism-performance-parity-gate farmer

Severity-ranked against current source; probes run 2026-11-28.

## R17-F1 — HIGH — Realism-heavy labels are absent from the live budget suite
**Finding.** `performance.ts#PERFORMANCE_BUDGETS:34-49` has six labels (tick, observation, dispatch_round, provider_day, catalog_load, scoring); grid night-close, phase_commit, archive_write/verify and manifest_write exist only in `PERFORMANCE_BASELINE.expectedP95Ms:529-537` and are measured by `runPerformanceProfile:351-522`. `checkBudget('grid_night_close', 101)` throws `RangeError: unknown performance budget: grid_night_close`.
**Evidence.** source-verified + runtime-probed. `runSelfCheck:277` runs only the six-label suite; the comparator now gates `pass`, so a grid p95 regression is detected only through `performanceParity`, not through a `BudgetCheck`.
**Impact.** A budget met by dropping the grid constraint is not expressible in the primary budget surface.
**Fix.** Add baseline-derived entries to `PERFORMANCE_BUDGETS` for `grid_night_close`, `phase_commit`, `archive_write`, `archive_verify`, `manifest_write`, `scoring_full`, and call `runPerformanceProfile` checks from `runSelfCheck`.
**Regressions.** + grid p95 95 ≤ 100 → check pass. − 301 → check fail and release step blocked.

## R17-F2 — MEDIUM — No fixed-seed `standard` ruleset hash/NAV parity proof
**Finding.** `engine/run-config.ts#resolveRunConfig` forces zones/grid off for `standard`, so a leak is structurally unlikely, but no script compares canonical hash/opening NAV/final NAV across the option. `ValidityEvidence` has no parity field and `RELEASE_COMMANDS` has no parity step.
**Fix.** Add a fixed-seed `--ruleset standard` parity command that toggles spatial flags and asserts identical canonical hash and NAV, and store the pair in the profile artifact.
**Regressions.** + identical hashes → pass. − hash changes with flags → gate fails.

## R17-F3 — MEDIUM — Profile artifact is emitted to stdout only, not written or hashed
**Finding.** `PerformanceProfile`/`PerformanceSample` carry platform, CPU, load, p50/p95/max, min/stdev and heap (`performance.ts:208-236`), but `scripts/validity-gates.ts#USAGE:48-84` has no `--profile/--out` flag and the type has no canonical `hash` or before/after parity proof field. Only `--collect --out` writes a bundle that embeds the profile flat.
**Fix.** Add `--profile --out <path>` writing canonical-hashed JSON with a `parity` block (`syncValue`, `shardedValue`, delta, worker counts) and a `labelCoverage` block.
**Regressions.** + artifact has 7 labels, metadata and delta 0. − missing label → fail closed.

## R17-F4 — LOW — Design doc contradicts current parity gating
**Finding.** `lat.md/validity.md:41` says the grid parity number is "not a release gate" and "never reaches ... a tool branch". Current `runSelfCheck.harnessPass` includes `performanceParity.pass` (`validity-gates.ts:308`), `runCollection.publishable` includes it (`:584`), and the release validity step is `--self-check` (`release.ts:101-112`).
**Fix.** Update the doc to say parity is a harness/release-step gate while still not mutating state, score, settlement or tool branches. (Not modified by this audit.)

## R17-F5 — LOW — Skip-unknown-label policy is correct but unobservable
**Finding.** `comparePerformanceProfile:552-561` skips labels with no committed expected p95 instead of inventing a budget, satisfying `lat.md/validity.md:41`. No `skippedLabels` field is emitted, so a newly added labelled case looks like a silent gap.
**Fix.** Emit `skippedLabels: string[]` and require the shipped label set in release.
**Regressions.** + all 7 labels compared, `skippedLabels:[]`. − new `grass_night_close` label → named as skipped.

## Now-fixed (stale findings removed)
- **Stale F1 "realism-heavy cases not part of live release gate" — PARTIALLY FIXED.** `comparePerformanceProfile` now gates self-check/collection; grid still absent from `PERFORMANCE_BUDGETS` (R17-F1).
- **Stale F2 "committed p95 comparator has no caller" — FIXED.** `validity-gates.ts:38-41,278-279,576-577`.
- **Stale F3 "night-close parity proof uncalled" — FIXED.** `performance.ts:383-407` computes it on every profile run.
- **Stale F5 "profile artifact never produced" — PARTIALLY FIXED.** Emitted in script JSON; no dedicated file artifact (R17-F3).
