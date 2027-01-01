# Prompt: The pilot and human-baseline farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: small pilots report their own instability, human-baseline records stay separate from model ranks, and the human-vs-model comparison is advisory rather than a ranked result**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the pilot and baseline surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/season-workflows.md#Pilots and human baselines` — pilot size, aggregation, cohorts, curriculum, reports and the human-vs-model view.
- `lat.md/season-workflows.md#Reports` — how pilot and season report artifacts are assembled.
- `lat.md/scoring.md#Rankability and validity gates` — why pilot and human records must never join a ranked board.
- `lat.md/validity.md#Publication gates` — minimum ranked sample and disclosure gates.
- `lat.md/validity-evidence.md#Capabilities and disclosure` — seed commitment and disclosure obligations.

From these documents first, understand how pilots, human cohorts and the curriculum are supposed to work, and what "advisory, never ranked" must guarantee.

## 2. Audit objective

Audit the pilot/human-baseline path as an operator runs it. Do not invoke a live model provider without explicit operator authorization; project manifests from a small scripted season and use stored human-baseline records where needed. Exercise a pilot below and at `PILOT_OFFICIAL_N`, a human baseline with replaced/foreign record kinds, and a model attempt labelled with a scenario id. Confirm that no model row can leak into the human anchor, no human row can join a leaderboard, and missing capability evidence is reported as null rather than inferred.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real report/gate effect, not a notice-only result):

1. **Pilot size** — is `PILOT_OFFICIAL_N` (5) odd and enforced, and does a sub-N season warn while still running?
2. **Pilot projection** — does `pilotAttemptsFromManifests` project only scored manifests, with no provider calls of its own?
3. **Pilot evaluation** — does `evaluatePilot` flag instability for fewer than 5 attempts or failure rate above 0.2, and use the median-of-N policy?
4. **Pilot invariants** — can model keys be mixed or duplicated, and does capability evidence stay null when unmatched?
5. **Pilot CLI** — does `pilot-report --strict-archives` require an unsealed-free manifest with verified archives and content hashes?
6. **Human cohorts** — are `HUMAN_COHORTS` and `CURRICULUM_SCENARIOS` complete and reachable?
7. **Curriculum attempt** — does `runCurriculumAttempt` grade objective predicates, require zero failed calls to pass, and not leak into scoring?
8. **Human report** — does `buildHumanBaselineReport` reject non-`human_baseline` records and derive `modelRowsExcluded` from record kinds?
9. **Generated-at provenance** — is `generatedAtCallerSupplied` recorded, and does the cohort comparison stay additive?
10. **Human-vs-model view** — does `buildHumanVsModelComparisonView` stay advisory (`ranked: false`, `comparableDimensions: ['labelled-only']`) and list unmatched scenarios instead of comparing them?
11. **Read tool** — does `get_human_baselines` stay read-only (`phase: '*'`), advisory, and score nothing?
12. **Evidence** — does a fixed-seed scripted exercise produce observable evidence that pilots and human anchors stay separated, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the pilot, curriculum and human-baseline helpers are wired and enforce their boundaries. Specifically verify:

- `src/farmbench/season/pilot.ts#PILOT_OFFICIAL_N`, `#PILOT_AGGREGATION_POLICY`, `#pilotAttemptsFromManifests`, `#evaluatePilot`, `#pilotVariance`
- `src/farmbench/season/cli.ts#runPilotReportCli`
- `src/farmbench/season/human-baseline.ts#HUMAN_COHORTS`, `#CURRICULUM_SCENARIOS`, `#findCurriculumScenario`, `#runCurriculumAttempt`, `#createHumanBaselineRecord`, `#buildHumanBaselineReport`, `#writeHumanBaselineReport`
- `src/farmbench/season/human-baseline.ts#modelScenarioRowFromResultRecord`, `#modelRowsExclusionBasis`, `#buildHumanVsModelComparisonView`
- `src/farmbench/tools/registry/advanced-systems.ts` `get_human_baselines` registration and handler
- Confirm the report rejects non-`human_baseline` kinds and that no code path calls a rank builder with human rows.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on pilots, human cohorts, curriculum and the advisory comparison. Do not audit farm mechanics beyond what these reports and read tools expose. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a test or tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/season/pilot-and-human-baseline-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the pilot/human-baseline loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed scripted exercise showing the observed result.
