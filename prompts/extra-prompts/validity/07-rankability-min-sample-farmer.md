# Prompt: The rankability-min-sample farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: only rankable outcomes enter leaderboards and small samples cannot be published as strong results**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scoring.md#Rankability and validity gates` — which outcomes are rankable, which are excluded, and what the minimum ranked sample is.

From these documents first, understand how the world, the four-phase clock, the relevant scoring contract, and the public tool surface are supposed to work, and what rankability and minimum-sample enforcement are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run several fixed-seed seasons, inspect which outcomes reach the leaderboard, then try to publish a strong-looking claim from fewer than five ranked runs. Deliberately inject a harness-failed attempt and see how it is handled. The audit is not about whether the farm is broadly profitable; it is about whether rankability and minimum-sample rules are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the rankability doc; does the agent see the rankable outcomes and the minimum ranked sample?
2. **Outcome classification** — from `--seed 1` runs, are outcomes classified as rankable or not via the exposed helpers?
3. **Exclusion check** — are non-rankable outcomes actually excluded from the leaderboard, not merely flagged?
4. **Failed-attempt handling** — trace replacing a harness-failed attempt; does it become rankable or stay excluded?
5. **Leaderboard build** — trace building the leaderboard; does it consume only rankable outcomes?
6. **Small-sample probe** — publish with fewer than five ranked runs; is the result blocked or only annotated smallSample?
7. **Strong-claim check** — try to present a small sample as a strong result; does any gate stop it?
8. **Evidence and settlement** — does a fixed-seed 365-day year produce observable evidence that ranking rules are enforced, or is the annotation advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** below five ranked runs is annotated smallSample, not blocked. Specifically verify:

- `src/farmbench/runner/rankability.ts#isRankable` — find its live callers; does it decide leaderboard inclusion?
- `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES` — is the allowlist actually consulted on every outcome?
- `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` — does exclusion remove outcomes or only label them?
- `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS` — is the threshold enforced as a hard gate?
- `src/farmbench/runner/rankability.ts#isSmallRankedSample` — is smallSample a warning or a publication block?
- `src/farmbench/runner/results.ts#buildLeaderboard` — does it filter to rankable outcomes only?
- `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` — can a failed attempt be swapped into ranking?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — does the agent see the relevant state and enabling tools before it acts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where rankability rules directly change them. The lens is whether rankability and minimum-sample enforcement is live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/rankability-min-sample/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
