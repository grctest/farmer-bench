# Findings and fixes — realism-performance-parity-gate farmer

Severity-ranked; each finding cites a live-caller chain or a probe actually run.

---

## F1 — HIGH — Realism-heavy budget cases are not part of the live release gate

**Finding.** `performance.ts#PERFORMANCE_BUDGETS:33-48` omits `grid_night_close` and all persistence/archive labels; `scripts/validity-gates.ts#runSelfCheck:208` calls only `runPerformanceSuite`, which measures 6 labels. The 7-label profiler (`performance.ts#runPerformanceProfile:335`) has no caller, so the grid case is never budgeted at release.

**Evidence (chain).** `release.ts#RELEASE_COMMANDS:37-48` → `runSelfCheck` → `runPerformanceSuite`; repo grep for `runPerformanceProfile`: definition only.

**Evidence (probe).** `--self-check --pretty` listed 6 labels; `checkBudget('grid_night_close',10)` → `RangeError: unknown performance budget: grid_night_close`.

**Impact.** A budget met by dropping the grid constraint would go unnoticed — exactly the failure mode this lens targets.

**Fix.** Add grid/persistence labels to `PERFORMANCE_BUDGETS` and call `runPerformanceProfile` from `runSelfCheck`, folding its checks into `harnessPass`.

**Regression scenarios.** Positive: profile with grid p95 95 ms ≤ 100 ms → gate pass. Negative: grid p95 301 ms → gate fail, release blocked.

---

## F2 — MEDIUM — The committed p95 comparator has no caller

**Finding.** `comparePerformanceProfile:516-533` is the only mechanism that detects a p95 regression against `PERFORMANCE_BASELINE`, but no production code invokes it.

**Evidence (probe).** Inflated `scoring_full.p95Ms=751` → `pass:false, failures:["scoring_full: p95 751ms > 750ms"]`; no emitted artifact contains it.

**Impact.** Regression detection is advisory-only even if someone runs the profiler manually.

**Fix.** Wire the comparator into `runSelfCheck`/`runCollection` and a blocking V11 gate (see prompt 14 F1/F2).

**Regression scenarios.** Positive: all p95s within tolerance → V11 pass. Negative: one label over limit → V11 fail.

---

## F3 — MEDIUM — Night-close parity proof is uncalled, though the math holds

**Finding.** `performance.ts#runPerformanceProfile:368-372` throws when `nightCloseSync` and `nightCloseShardedInline` diverge by >1e-9; the entire function has no caller.

**Evidence (probe).** Inline `bun -e` on the synthetic input → both `0.8499602575533354`, delta 0.

**Impact.** Equivalence is real but not continuously enforced; a future kernel change could silently desynchronize the paths.

**Fix.** Extract `assertNightCloseParity()` from the profiler and call it directly from `runSelfCheck`.

**Regression scenarios.** Positive: delta 0 → assertion passes. Negative: perturb a shard partial → assertion throws, release blocked.

---

## F4 — MEDIUM — `standard` ruleset parity has no fixed-seed proof

**Finding.** `run-config.ts#resolveRunConfig:140-148` forces zones/grid off for `standard`, so the option cannot leak into `standard` by construction, but no script compares canonical hash/NAV across the option, and no run was probed here.

**Evidence (chain).** No ruleset parity field in `ValidityEvidence`; no parity step in `RELEASE_COMMANDS`.

**Impact.** A future change that makes `standard` inherit a realism knob would not be caught by a gate.

**Fix.** Add a fixed-seed `--ruleset standard` hash/NAV parity command and store the pair of hashes in the profile artifact.

**Regression scenarios.** Positive: standard hash unchanged with spatial flags toggled off. Negative: hash changes → gate fails.

---

## F5 — MEDIUM — Profile artifact is never produced or hashed

**Finding.** `PerformanceProfile`/`PerformanceSample` carry platform, CPU, load, p50/p95/max, min/stdev and heap (`performance.ts:194-220,486-496`), but no command writes the artifact and the type has no canonical `hash` or parity proof field.

**Evidence (chain).** `runPerformanceProfile` has no caller; `scripts/validity-gates.ts#USAGE:42-68` has no `--profile` flag.

**Impact.** The auditor cannot obtain the before/after p95 + hash-parity evidence the prompt requires.

**Fix.** Add `--profile --out <path>` to `validity-gates.ts`, write canonical-hashed JSON, include a `parity` block with both values and delta.

**Regression scenarios.** Positive: artifact contains 7 labels, metadata and parity delta 0. Negative: missing label → fail closed.

---

## F6 — LOW — Skip-unknown-label policy is correct but unobservable

**Finding.** `comparePerformanceProfile:522-527` skips labels with no committed expected p95 instead of inventing a budget, satisfying `lat.md/validity.md:41`. Because the function has no caller and the live budget suite has no grid label, a newly added labelled case is simply absent from release evidence rather than visibly skipped.

**Evidence (chain).** `if (expected === undefined) continue` at `:526`; `--self-check` emits no `skippedLabels` field.

**Impact.** Coverage gaps look like passes.

**Fix.** Emit `skippedLabels: string[]` alongside profile results and require the shipped label set to be present in release.

**Regression scenarios.** Positive: all 7 labels compared, `skippedLabels:[]`. Negative: new `grass_night_close` label → `skippedLabels` names it and release fails closed.
