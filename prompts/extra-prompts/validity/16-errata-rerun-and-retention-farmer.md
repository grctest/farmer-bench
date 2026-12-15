# Prompt: The errata rerun and retention farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: a rule change forces a rerun and replacement-only retention bounds published evidence**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/validity.md#Publication gates` — how errata, reruns, and drift feed a publish decision.
- `lat.md/season-workflows.md#Reports` — how leaderboards and reports select evidence.
- `lat.md/validity-evidence.md#Baselines` — what retained evidence is supposed to prove.

From these documents first, understand how the world, the four-phase clock, the relevant simulation contract, and the public tool surface are supposed to work, and what rerun-forcing and replacement-only retention are supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Run a fixed-seed season, change a rule hash, then try to republish old evidence; also try to replace a provider-failed attempt and see whether the retention assertions reject it. The audit is not about whether the farm is broadly profitable; it is about whether rerun-forcing and replacement-only retention are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — read the publication, reports, and baseline docs; does the agent see the no-overwrite and rerun policies?
2. **Drift detection** — change `rulesHash` or `scoringHash` in provenance; does `detectAdapterDrift` flag a new-entry requirement?
3. **Rule-change rerun** — does `requiresRerunForRuleChange` force fresh runs instead of accepting errata?
4. **Retention probe** — try to replace a `provider_failure` attempt; does `assertReplacementOnlyForHarnessError` reject it?
5. **Harness replacement** — replace a real archived `harness_error` attempt; is the original seed and evidence retained?
6. **Report wiring** — do `buildSeasonLeaderboard` / `writeSeasonReport` consult drift, rerun, or replacement rules?
7. **Publication wiring** — does any release path refuse stale evidence after a rule change or a bad replacement?
8. **Evidence and settlement** — does stale evidence get rejected and a non-harness replacement blocked, or are these advisory?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** rule-change rerun is enforced only by the release wrapper (not `farmbench publish` or the season report), the errata register's `requiresRerun` is advisory, and adapter drift is reachable only through conditional V12. Specifically verify:

- `src/farmbench/validity/errata.ts#requiresRerunForRuleChange` — trace its live callers; is the rerun enforced in the publish gate and report write, or only in the release wrapper?
- `src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError` — trace its live callers; is replacement-only policy enforced on the report path, and does `sameSeed` actually compare seeds?
- `src/farmbench/validity/bundles.ts#detectAdapterDrift` — its only path is `assertSameAdapterEntry` in V12's adapter branch; does adapter drift force a separate leaderboard entry anywhere else?
- `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` — confirm it rejects non-`harness_error` attempts and is reached via the public season API.
- `src/farmbench/season/reports.ts#buildSeasonLeaderboard` — does it check drift/rerun before ranking manifests?
- `scripts/release.ts#runReleaseWorkflow` — does the rule-change rerun gate refuse stale evidence, and is the errata register consulted?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `scripts/validity-gates.ts#runCollection` evidence and the leaderboard result — the agent must see a specific drift or replacement-policy violation surface as a blocked publication; a rule change that can still be republished through `farmbench publish` is the finding.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nutrient tech trees, marketing or livestock systems except where a rerun or retention rule directly changes them. The lens is whether rerun-forcing and replacement-only retention are live, observable and correct.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/validity/errata-rerun-and-retention/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
