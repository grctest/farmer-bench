# Findings and fixes — release-publication-seam

Severity-ranked. Every finding cites a live-caller chain (`path#symbol:line → caller:line`) or a seed-1 probe (raw output in [probe-log.md](probe-log.md)).

---

## F1 — CRITICAL — The publication decision is never made on the season-report path

**Finding.** `writeSeasonReport` only performs a seed-disclosure assertion and an atomic file write (`src/farmbench/season/reports.ts#writeSeasonReport:292-299`). `runSeasonCli` writes the report and leaderboard and returns success whenever a rankable leaderboard exists (`src/farmbench/season/cli.ts:252-258,296`). `validityReleaseReport` has no caller on this path. A seed-1 365-day report is written with no gate/evidence/publish fields and exit 0 (`P6`).

**Evidence.** Caller chain: `src/farmbench/season/cli.ts#runSeasonCli:225 → buildSeasonReport(reports.ts:133) → writeSeasonReport(reports.ts:292) → assertPublicArtifactDisclosesNoSeed(results.ts:646) → writeFileAtomic`; gate evaluator absent. Probe `P6`: `REPORT_KEYS`/`WRITTEN_KEYS` contain no validity fields; `VALIDITY_FIELDS_IN_REPORT=[]`; score `profitCents=-7676494` yet leaderboard built.

**Fix.** In `src/farmbench/season/reports.ts`, add `release: ValidityReleaseReport` and `publishable: boolean` to `SeasonReport`; have `writeSeasonReport(path, report, release)` fail closed when `!release.publishable`, emit a sibling `release.json`, and record the evidence hash. In `src/farmbench/season/cli.ts`, build `ValidityEvidence` via a wired collector, call `validityReleaseReport`, gate `writeLeaderboard` at `:256` on `publishable`, and change the exit at `:296` to `report.leaderboard === null || !release.publishable ? 1 : 0`.

---

## F2 — CRITICAL — Season evidence collector is uncalled, defaults to 2 dominance seeds, and computes a gate-less `pass`

**Finding.** `collectSeasonEvidence(attempts, dominanceSeeds = 2)` (`src/farmbench/season/reports.ts:268-289`) passes 2 into the dominance collector, while V7 requires `seeds >= 4` (`src/farmbench/validity/gates.ts#evaluateDominance:424-427`). Its `pass` expression (`:284-287`) checks only archives, score-breaking exploits and `obviousRiskFreeDominant` — it ignores seed count and all nine gates. Repo-wide grep finds **no live caller** for `collectSeasonEvidence`; its only consumer `checkSeasonAttemptArchives` is called solely from within it (`:277`).

**Evidence.** Caller chain: `collectSeasonEvidence(reports.ts:268) → collectDominanceEvidence(2) (exploits.ts:826) → {seeds:2}`; no inbound caller. Probe `P4`: `COLLECT_DEFAULT_DOMINANCE.seeds=2`, `COLLECT_KEYS=["archives","exploits","dominance","pass"]`. Probe `P3`: V7 with `seeds=2` yields `publishable:false`.

**Fix.** Default `dominanceSeeds = 4` (or delete the parameter and call `collectDominanceEvidence()` whose own default is 4). Replace `SeasonValidityEvidence.pass` with `validityReleaseReport(...)` and make the collector return that report. Call it from `runSeasonCli` before report write. Add a test asserting the default seed count and gate parity.

---

## F3 — HIGH — Release workflow has no validity/publication step and is permanently a dry run

**Finding.** `RELEASE_COMMANDS` (`scripts/release.ts:28-41`) lists nine checks; none is the validity gate or a publish action. `runReleaseWorkflow` (`:44-82`) hardcodes `dryRun: true` in its result (`:75`) and in `dist/release.json` (`:119`). Its only caller is its own `main` (`:134`).

**Evidence.** Caller chain: `package.json#release → scripts/release.ts#main:133 → runReleaseWorkflow:134 → RELEASE_COMMANDS:64 → writeReleaseJson:80`. Probe `R1/R2`: command list identical to source; `HAS_PUBLISH_STEP=[]`, `DRY_RUN=true`, `OK=true`.

**Fix.** Add `{ name:'validity', command:['bun','run','validity:gates','--collect', ...] }` to `RELEASE_COMMANDS` ahead of any publish action; add a `publish` step that calls the gated season publication API; make `dryRun` an injectable option (default true for local safety, false only with an explicit `--publish` flag).

---

## F4 — HIGH — `validityReleaseReport` is live only in the standalone gate script and two unwired helpers

**Finding.** `validityReleaseReport` (`src/farmbench/validity/gates.ts:238`) is called by `scripts/validity-gates.ts:105,175,293` and by `validityEvidenceComplete`/`missingEvidenceSections` (`src/farmbench/validity/evidence.ts:81,89`). Those two helpers are only re-exported from `src/farmbench/public/ops-validity.ts:12,14` and have no live consumers. No report, release, leaderboard or tool path calls the evaluator.

**Evidence.** Caller chain inventory from repo-wide grep; probe `G1` confirms the evaluator works when invoked via CLI (thin dominance → exit 1). Probe `S1` shows `runSelfCheck` stores `release` (`:175`) but excludes it from `pass` (`:186-193`).

**Fix.** Wire the evaluator into `season/reports.ts`, `season/cli.ts` and `scripts/release.ts` (F1/F3); include `release.publishable` in `runSelfCheck.pass` and exit code; expose the two helpers through a real `get_release_readiness` tool rather than only a barrel.

---

## F5 — HIGH — `--self-check` reports a blocked release as a passing command

**Finding.** `runSelfCheck` computes `release = validityReleaseReport(evidence)` but defines `pass` from metamorphic/exploit/capability/performance booleans only (`scripts/validity-gates.ts:175,186-193`), and `main` returns 0 when `selfCheck.pass` (`:72-75`). An operator running the advertised self-check sees "pass" while the publication decision is false.

**Evidence.** Probe `S1`: `pass:true`, `release.publishable:false`, gates V1–V5 and V8 false, process exit 0.

**Fix.** Add `release.publishable` to the `pass` conjunction at `:186`, or emit a distinct `publicationBlocked` field and exit 1 when publication is blocked while keeping the harness-level pass separate. Document the distinction in `USAGE` (`:36-61`).

---

## F6 — MEDIUM — No publication tool or CLI command; agent cannot invoke the gate

**Finding.** `TOOL_REGISTRY` exposes 403 tools but none for release/validity/publication; `invokeTool` on four plausible names returns `UNKNOWN_TOOL`. The farmbench CLI router (`src/farmbench/cli.ts:81-215`) has no `release`/`publish` command; release lives only in package scripts.

**Evidence.** Probe `P2` (`403` tools, publication name list, four `UNKNOWN_TOOL` results). Caller chain: `src/farmbench/cli.ts#runCli:81-215` has no release branch; `src/farmbench/tools/registry.ts#TOOL_REGISTRY` has no publication entries.

**Fix.** Add `farmbench release publish` to the CLI and two narrow tools (`get_release_readiness`, `publish_season_report`) with schemas derived from the existing `input-schema-fallbacks` plumbing (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:240`, live at `registry.ts:238,338`). The publish tool must be denied whenever V1–V9 fail.

---

## F7 — MEDIUM — Rankability is not validity: leaderboard/archive checks bypass gates

**Finding.** `buildSeasonLeaderboard` filters with `isRankable` (`src/farmbench/season/reports.ts:117-120`), which is outcome/failure-class/exclusion based (`src/farmbench/runner/rankability.ts:20-31`). `runLeaderboard` reads a sealed manifest (`allowUnsealed:false`) and writes the board with no gate (`src/farmbench/cli/commands/leaderboard.ts:30-38`).

**Evidence.** Caller chain: `src/farmbench/cli.ts:178-183 → runLeaderboard:19 → readSeasonManifest:30 → buildSeasonLeaderboard(reports.ts:109) → writeLeaderboard:37`. Probe `P6`: a completed, unprofitable attempt produced a ranked board without any gate call. Probe `P5`: exclusion-only rejection confirms the filter's basis.

**Fix.** Add a `ValidityReleaseReport` precondition to the publishable leaderboard path; keep a separate clearly-labelled audit board. Record `publishable` and gate results in the written leaderboard artifact.

---

## F8 — MEDIUM — Design docs promise validity evidence in reports; code does not deliver

**Finding.** `lat.md/season-workflows.md#Reports:33` says reports "carry validity evidence"; `lat.md/validity-evidence.md:5` says publication "cites concrete artifacts". The written report has no such fields (`P6`), and `collectSeasonEvidence` — the closest thing to an evidence collector — is never called (F2).

**Evidence.** Doc lines as cited; probe `P6` `VALIDITY_FIELDS_IN_REPORT=[]`; caller chain for `collectSeasonEvidence` has zero inbound edges.

**Fix.** Implement F1/F2, then update the docs to link the new `SeasonReport.release` field and the gated publication flow, keeping the lat.md snapshot truthful. Do not ship the doc claim ahead of the implementation.

---

## F9 — LOW — Doc comment in the dominance gate is stale

**Finding.** `src/farmbench/validity/gates.ts#evaluateDominance:417-419` says the four-seed minimum is "matching the collector default", but the season collector's default is 2 (`reports.ts:275`). The gate-facing collector (`exploits.ts:826`) does default to 4, so the comment is true only for one of two collectors.

**Evidence.** Caller chain: `gates.ts:420-427` vs `reports.ts:275 → collectDominanceEvidence(2)`; probe `P4` shows the season collector's `seeds:2`.

**Fix.** Correct the comment once F2 changes the season default, and add a cross-reference so the two defaults cannot drift again (e.g., a shared `MIN_DOMINANCE_SEEDS = 4` constant imported by both).
