# Prompt: The release-publication-seam farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a season report cannot be published without V1-V9 and with thin dominance evidence**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/season-workflows.md#Reports` — how a season leaderboard and evidence are assembled into a report.
- `lat.md/scripts-and-tooling.md#Calibration and release` — the release commands and workflow that publish a season.

From these documents first, understand how the world, the four-phase clock, the relevant release contract, and the public tool surface are supposed to work, and what V1-V9 plus dominance-evidence publication is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed-seed season, write its report, then try to publish with V1-V9 gates failing and with the default thin dominance evidence. You do not hand-author a passing report or skip the release workflow. The audit is not about whether the farm is broadly profitable; it is about whether season-report publication gating is live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the reports and release docs; does the agent see the command surface and the publication preconditions?
2. **Command exposure** — are the release commands registered and routed from a `--seed 1` run?
3. **Report build** — trace building the season leaderboard; does it consume settled, rankable results?
4. **Evidence collection** — trace collecting season evidence; does it include V1-V9 status and dominance seeds?
5. **Report write** — does writing the report record the gates and evidence, or just emit prose?
6. **Gate call check** — does the report or release path actually call the validity release report, or bypass it?
7. **Dominance-seed probe** — publish with dominanceSeeds below 4 (the default is now 4); is it blocked by the evidence collector or by V7's minimum of 4?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that publication is gated by V1-V9 and sufficient dominance, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** reports never call validityReleaseReport, and V7 dominance is accepted without a verifier (dominanceSeeds now defaults to 4). Specifically verify:

- `scripts/release.ts#RELEASE_COMMANDS` — find its live callers; is the publish command exposed and routed?
- `scripts/release.ts#runReleaseWorkflow` — does it enforce validity and dominance before publishing?
- `src/farmbench/season/reports.ts#buildSeasonLeaderboard` — does it consume only settled, rankable results?
- `src/farmbench/season/reports.ts#collectSeasonEvidence` — does it collect V1-V9 status and dominance seed count?
- `src/farmbench/season/reports.ts#writeSeasonReport` — does it gate publication or only write files?
- `src/farmbench/validity/gates.ts#validityReleaseReport` — find its live callers; do the report/release paths actually call it?
- Confirm the default dominanceSeeds value cannot satisfy V7's minimum of 4 without an explicit override.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where release publication gating directly changes them. The lens is whether season-report publication gating is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/release-publication-seam/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
