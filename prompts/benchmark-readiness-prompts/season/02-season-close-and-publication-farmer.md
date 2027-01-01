# Prompt: The season-close and publication farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a season can only close when every completed attempt has a valid archive, every failure is classified, harness failures have a same-seed replacement, and published boards, reports and costs include only rankable attempts**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the publication surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/season-workflows.md#Reports` — leaderboards, season reports, `leastLoss`, archive re-verification and seed disclosure.
- `lat.md/season-workflows.md#Cost and closure reporting` — cost reports, closure assertions, archive seals, seed-set commitment and harness replacement.
- `lat.md/scoring.md#Rankability and validity gates` — rankable outcomes, minimum ranked attempts, basis consistency and publication gates.
- `lat.md/validity.md#Publication gates` — V1–V13 and the strict release profile.
- `lat.md/validity-evidence.md#Capabilities and disclosure` — seed commitment and disclosure evidence.

From these documents first, understand how a completed season becomes a publishable leaderboard/report/cost artifact, and what fail-closed closure is supposed to guarantee.

## 2. Audit objective

Audit the season-close and publication path as an operator runs it. Do not invoke a live model provider without explicit operator authorization; use deterministic scripted/mock attempts or a small fixed-seed season where needed. Include a completed attempt, a failed attempt, a harness error that needs a same-seed replacement, and a board with fewer than `MIN_RANKED_ATTEMPTS`. Confirm that mixed seasons, missing archives, unclassified failures and unseeded artifacts fail closed rather than publishing. The audit is not about farm profitability; it is about whether closure and publication gating are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real gate or settlement effect, not a notice-only result):

1. **Leaderboard build** — does `buildSeasonLeaderboard` include only rankable attempts by default, support the audit board, default to the forced basis, and throw when nothing is rankable?
2. **Season report** — does `buildSeasonReport` carry `NO_ACTION_POLICY`, non-scoring NAV audits, `leastLoss`, and refuse attempts from mixed seasons?
3. **Archive verification** — does `checkSeasonAttemptArchives` re-verify each archive checksum and the saved-score match without re-executing runs?
4. **Cost report** — does `buildModelCostReports` key by provider **and** `modelKey`, reject non-finite/negative rates, and leave the estimate null when no per-token rate is supplied?
5. **Closure** — does `assertSeasonCloseable` require an archive for every completed attempt and a classified, archived record for every failure?
6. **Harness replacement** — does `replaceHarnessFailedAttempt` create a same-seed replacement only for an archived harness failure, keep the seed unchanged, and end the chain on a failed replacement?
7. **Archive seal** — does `sealSeasonArchives` hash actual archive bytes when a reader is supplied, and fold sorted hashes into one `archiveSeal`?
8. **Seed commitment** — do `commitSeasonSeedSet` and `commitEffectiveSeedSet` bind the declared/effective seed sets (with replicate seeds for V1)?
9. **Disclosure guard** — does `writeSeasonReport` call `assertPublicArtifactDisclosesNoSeed` before the atomic write?
10. **Strict publication path** — does `readPublicationSeasonManifest` require `allowUnsealed: false`, archive verification and a content hash on every attempt?
11. **Evidence** — does a fixed-seed season produce observable evidence that closure and publication gates reject bad artifacts, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the reports, closure helpers and gates actually fire, or whether they are published but never called. Specifically verify:

- `src/farmbench/season/reports.ts#buildSeasonLeaderboard`, `#buildSeasonReport`, `#collectSeasonEvidence`, `#writeSeasonReport`, `#checkSeasonAttemptArchives`, `#manifestsToResultRecords`
- `src/farmbench/season/manager.ts#assertSeasonCloseable`, `#sealSeasonArchives`, `#replaceHarnessFailedAttempt`, `#commitSeasonSeedSet`, `#commitEffectiveSeedSet`, `#seasonArchiveContentHash`
- `src/farmbench/season/manifests.ts#readPublicationSeasonManifest`, `#writeSeasonManifest`, `#readSeasonManifest`
- `src/farmbench/season/orchestration.ts#buildModelCostReports`
- `src/farmbench/runner/results.ts#assertPublicArtifactDisclosesNoSeed`
- `src/farmbench/runner/rankability.ts#isRankable`, `#leastLossSummary`, `#MIN_RANKED_ATTEMPTS`
- `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#validityReleaseReport`
- Confirm the closure and report paths actually call these helpers (find live callers), and that a rejected artifact never reaches an atomic write or a printed leaderboard.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on season closure, archive sealing and report/publication gates. Do not audit farm mechanics beyond what a published season artifact directly exposes. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a test or tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/season/season-close-and-publication-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the closure/publication loop and the relevant contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a small scripted season exercise showing the observed result.
