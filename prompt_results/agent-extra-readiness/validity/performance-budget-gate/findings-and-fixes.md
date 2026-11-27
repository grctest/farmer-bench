# Findings and fixes — performance-budget-gate farmer

Severity-ranked. Every finding cites either a live-caller chain (with the caller) or a fixed-seed `--seed 1` / `--self-check` probe result. Line numbers refer to the audited tree.

---

## F1 — CRITICAL — The committed-baseline comparator has no production caller

**Finding.** `src/farmbench/validity/performance.ts#comparePerformanceProfile` (516-533) and `#PERFORMANCE_BASELINE` (500-513) are the entire "committed baseline gate" described in `lat.md/validity.md#Performance profile evidence`, but they are never invoked by production code.

**Evidence (live-caller chain).** Repo-wide grep for `comparePerformanceProfile`: only `tests/unit/zz-todo-v3-contracts.test.ts:96, 279, 1087` (a synthetic *passing* profile assertion and a type check). No `src/` or `scripts/` caller. `PERFORMANCE_BASELINE` appears only as `comparePerformanceProfile`'s default parameter. `runPerformanceProfile` appears only at `scripts/unused-exports-baseline.json:251` (declared unused). `summarizeBudgetChecks` likewise at `:252`.

**Evidence (probe).** `runPerformanceProfile({samples:4,warmupSamples:1})` produced 7 valid samples and `comparePerformanceProfile(profile) → {"pass":true,"failures":[]}`; `bun run validity:gates -- --self-check` printed only the budget suite, no profile and no baseline comparison.

**Impact.** The documented baseline-comparison contract is advisory/dead code. A p95 regression never reaches a decision.

**Fix.** In `scripts/validity-gates.ts#runSelfCheck` (after line 173) and `#runCollection` (around line 287), call `const profile = await runPerformanceProfile(); const profileCompare = comparePerformanceProfile(profile);` and attach both to `evidence` and to the emitted JSON. Add a `performance` section to `ValidityEvidence` (`gates.ts:148-161`) and a gate in `evaluateValidityGates` that fails when `profileCompare.failures.length > 0`. Remove both symbols from `scripts/unused-exports-baseline.json` once called.

---

## F2 — CRITICAL — No performance signal can block `validityReleaseReport`

**Finding.** `src/farmbench/validity/gates.ts#ValidityGateId` (15-24) enumerates only V1–V9; `ValidityEvidence` (148-161) has no performance field; `#validityReleaseReport` (238-246) publishes iff those nine gates pass. V8 is calibration *metrics* (`CalibrationMetricEvidence`, lines 130-137), not a performance gate.

**Evidence (probe).** With a real breached profile (`scoring_full` p95 751 ms vs 750 ms tolerance), `comparePerformanceProfile → pass:false, failures:["scoring_full: p95 751ms > 750ms"]`, while `validityReleaseReport(collectAutomatedValidityEvidence())` returned `evidence keys: ["v6","v7","v9"]`, `gate ids: V1..V9`, `gate matching /perf/: none`, and an unchanged `publishable`. The breach is not an input to the decision.

**Impact.** This is the precise "advisory profile instead of a gate" defect the audit targets.

**Fix.** Extend `ValidityEvidence` with `v10?: {checks: readonly BudgetCheck[]; profileFailures: readonly string[]}`; add `'V10'` to `ValidityGateId`, `GATE_NAMES`, and `evaluateValidityGates`; implement `evaluatePerformance` mirroring `evaluateCalibration` (fail closed on any failed check or profile failure). Feed it from F1's new evidence.

---

## F3 — HIGH — `RELEASE_COMMANDS` contains no performance or calibration gate

**Finding.** `scripts/release.ts#RELEASE_COMMANDS` (28-41) runs metadata, security, types, lint, arch, catalog, golden, cli-help, smoke — nothing about validity, performance, or calibration. `runReleaseWorkflow` (44-82) declares `ok` from only those steps. `package.json#check` (line 15) also omits `validity:gates` and `calibration:report`.

**Evidence (live-caller chain).** `scripts/release.ts#runReleaseWorkflow:64` iterates `RELEASE_COMMANDS`; grep of the file shows zero occurrences of `performance`, `calibration`, `validity:gates`, or `self-check`. `scripts/validity-gates.ts#runSelfCheck` is called only from `main` at `validity-gates.ts:72`, never from release.

**Impact.** `bun run release` can report `ok:true` and write `dist/release.json` while budgets/baseline are breached.

**Fix.** Add `{name:'validity-performance', command:['bun','run','validity:gates','--','--self-check']}` to `RELEASE_COMMANDS` (after `smoke`), keep the fail-fast break at line 68, and add `bun run validity:gates` + `bun run calibration:report` to `package.json#check`. Add a test with an injected `execute` that returns 1 for that step and asserts `runReleaseWorkflow().ok === false`.

---

## F4 — HIGH — `calibrationAcceptanceGate` decides only inside a report, not at publication

**Finding.** `src/farmbench/validity/calibration.ts#calibrationAcceptanceGate` (1295-1345) returns a genuine fail-closed `{ok, status, blockers}`, but its only live caller is `scripts/calibration-report.ts:1095` inside `buildCalibrationRelease`, which folds blockers into its own `ok` and prints a report. It is not exported to any public facet and is not a release step.

**Evidence (live-caller chain).** `calibrationAcceptanceGate` → `scripts/calibration-report.ts#buildCalibrationRelease:56` → `#runCalibrationReport:1170` → standalone `process.exitCode` at `:1233`. The publication gate `gates.ts#evaluateCalibration:432-466` reads `evidence.v8.metrics` (`withinBand`/`waived`) supplied via `parseCalibrationEvidence`, **not** the acceptance-gate object. Neither `calibration:report` nor `validity-gates --collect --calibration-evidence` appears in `RELEASE_COMMANDS`.

**Impact.** A rejected/scoped calibration deviation cannot be shown to block a release through the documented gate.

**Fix.** Extend `ValidityEvidence['v8']` with `acceptanceGate: {ok: boolean; blockers: readonly string[]}`; have `scripts/calibration-report.ts#buildCalibrationRelease` include `release.acceptanceGate` in its `--evidence-out` JSON and `parseCalibrationEvidence` carry it; make `gates.ts#evaluateCalibration` fail when `acceptanceGate.ok === false`. Then wire the commands per F3.

---

## F5 — MEDIUM — Two disjoint performance vocabularies make baseline breaches uncheckable by `checkBudget`

**Finding.** `PERFORMANCE_BUDGETS` labels (`performance.ts:33-48`) are `tick, observation, dispatch_round, provider_day, catalog_load, scoring`. `PERFORMANCE_BASELINE.expectedP95Ms` labels (`performance.ts:500-513`) are `scoring_full, phase_commit, archive_write, archive_verify, manifest_write, grid_night_close, provider_day`. Only `provider_day` overlaps.

**Evidence (probe).** `--self-check` exercised the six budget labels; `runPerformanceProfile` produced the seven baseline labels. `checkBudget('phase_commit', …)` would throw `RangeError: unknown performance budget: phase_commit`, so persistence/archive p95 breaches cannot be turned into a `BudgetCheck` at all.

**Impact.** Even after F1/F2 wiring, a profile breach cannot be expressed in the budget-check half of the evidence without a namespace bridge.

**Fix.** Add budget entries for the persistence/archive/grid labels (e.g. `{label:'phase_commit', maxMs: 1500}` derived from baseline tolerances) or change `comparePerformanceProfile.failures` into `BudgetCheck`-shaped rows and feed those to the V10 gate directly. Keep one `LABEL → {budget, baselineP95}` registry in `performance.ts`.

---

## F6 — MEDIUM — `--self-check` emits contradictory signals and is not a release gate

**Finding.** `scripts/validity-gates.ts#runSelfCheck` sets `pass = ... && performance.pass` (186-192) but computes `release = validityReleaseReport(evidence)` (175) from `collectAutomatedValidityEvidence()`, which has no performance field.

**Evidence (probe).** `--self-check --pretty` returned `pass:true` (all budgets passed) **and** `release.publishable:false` (V1–V5, V8 fail closed on missing evidence) in the same document. A future budget breach would flip `pass` to false while leaving `release.publishable` untouched; an agent reading the wrong field draws the wrong conclusion.

**Impact.** The tool's own top-level `pass` is not the publish decision, and neither is gated by the baseline.

**Fix.** Split the output into `performance: {pass, checks, profileCompare}` and `release: {publishable, results}`, and document that only `release.publishable` is the publication decision. After F1/F2, make `performance` an input to `release` so the fields agree. Optionally collect full V1–V9 evidence in `--collect` mode before calling the release report.

---

## F7 — MEDIUM — No public surface or agent-facing tool exposes budgets/baseline, and the breach path is untested

**Finding.** `src/farmbench/public/ops-validity.ts` (the validity facet re-exported by `index.ts`) exports evidence/gate helpers but nothing from `performance.ts` and no `calibrationAcceptanceGate`. `tests/unit/zz-todo-v3-contracts.test.ts:257-279` asserts only `comparePerformanceProfile(profile).pass === true` for a synthetic one-sample profile.

**Evidence (chain + probe).** Grep over `src/farmbench/public/*.ts` and `index.ts`: zero performance imports. `--seed 1` public-surface probe: `createRun({seed:'1'}) → createSession → invokeTool('get_observation')` returned an `ok:true` envelope with no budget/baseline/gate fields. The failure case (`failures` array populated, gate blocked) has no test.

**Impact.** The agent cannot see, trigger, or reason about the gate; regressions in the comparator's failure path would go unnoticed.

**Fix.** Export `performanceBudgetStatus()` (and `runPerformanceGates()`) from `public/ops-validity.ts`; add a read-only `get_performance_budget` tool or observation field. Add tests: (a) inflate a p95 past `ceil(expected * 3)` and assert the exact failure string, (b) assert a release gate flips from publishable to blocked under that breach.
