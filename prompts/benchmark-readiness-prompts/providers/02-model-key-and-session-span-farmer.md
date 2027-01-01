# Prompt: The model-key and session-span farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: two providers serving the same model name never merge their medians or costs, session span is an identity field, and a resumed season refuses a changed session span**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the provider/model identity surface — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/scoring.md#Season orchestration` — `medianNavByModel` keying by provider **and** `modelKey`, and attempt identity.
- `lat.md/season-workflows.md#Progress and resume` — how a resumed season compares run-config identity, including session span.
- `lat.md/providers.md#Session loop` — session span buckets and conversation boundaries.
- `lat.md/providers.md#Fidelity and perturbation` — the run-config knobs (difficulty, observability, perturbation) that must match on resume.
- `lat.md/validity-evidence.md#Capabilities and disclosure` — fairness knob pinning.

From these documents first, understand how attempt identity, provider model keys and session spans are supposed to be carried and compared, and what "no cross-provider model collapse" must guarantee.

## 2. Audit objective

Audit the model-key and session-span path with deterministic in-process providers. Do not invoke a live remote provider or spend tokens without explicit operator authorization; use `ScriptedProvider` with two provider names and the same model name. Exercise: two providers with the same model key, a replicate seed, a session span of 1 vs 30, a resumed season whose session span changed, and a cost report over the two providers. Confirm that medians and costs stay separate, and that resume rejects the changed span. The audit is not about farm profitability; it is about whether identity and comparability are live, observable and correct.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real identity/comparability effect, not a notice-only result):

1. **Model identity** — does every attempt manifest carry both provider and `modelKey`, and does the run directory/path encode the model key safely?
2. **Median aggregation** — does `medianNavByModel` key on provider **and** `modelKey` while reading the forced-liquidation NAV, so equal model names across providers cannot merge?
3. **Cost aggregation** — does `buildModelCostReports` use the same provider **and** `modelKey` keying, reject invalid rates, and leave cost null when no rate is supplied?
4. **Session-span vocabulary** — does `SESSION_SPAN_DAYS` allow only the documented values (default 1; 7/30/90/365)?
5. **Conversation boundaries** — does `spanBucketFor` / `conversationModeFor` assign fixed span buckets, with `per-day` for span 1 and `span:<n>` otherwise?
6. **Attempt identity** — does `attemptRunConfigIdentity` / `AttemptRunConfigIdentity` pin horizon, difficulty, observability, perturbation, session span and the rules/catalog/scoring hashes?
7. **Resume refusal** — does `orchestrateSeason` refuse a resume when any identity field (including session span) differs?
8. **Leaderboard grouping** — does the published board/report keep provider+model keys distinct rather than grouping by the bare model string?
9. **Job/server limits** — does the server/job path validate the configured session span against the same vocabulary?
10. **Evidence** — does a scripted, two-provider season produce observable proof that medians/costs separate and resume refuses a span change, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the provider/model identity helpers are wired and enforce their contract. Specifically verify:

- `src/farmbench/season/orchestration.ts#AttemptRunConfigIdentity`, `#RUN_CONFIG_IDENTITY_FIELDS`, `#buildModelCostReports`, `medianNavByModel`
- `src/farmbench/season/attempt.ts#attemptRunConfigIdentity`
- `src/farmbench/providers/job-limits.ts#SESSION_SPAN_DAYS`
- `src/farmbench/providers/conversation.ts#spanBucketFor`, `#conversationModeFor`
- `src/farmbench/persistence/run-directory.ts` (`modelKey` path segment) and `src/farmbench/persistence/run-manager.ts` (`modelKey` identity)
- `src/farmbench/validity/publish-gate.ts` per-model counting
- Confirm the resume path compares every identity field (`RUN_CONFIG_IDENTITY_FIELDS`) and cannot resume with a different session span.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on model/provider identity keying, session-span vocabulary and resume identity. Do not audit farm mechanics beyond what attempt identity exposes. Do not weaken an identity check or merge two providers to make a test pass; report the gap instead. Expected rejections (mismatched span) are successful outcomes; a silent merge is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/benchmark-readiness/providers/model-key-and-session-span-farmer/` under `prompt_results/` (separate from the other result roots). Within it create markdown documents mapping each stage of the identity loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a small scripted two-provider exercise showing the observed result.
