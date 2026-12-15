# Prompt: The advisor-standing farmer

You are auditing FarmBench for agentic readiness under **one narrow systems lens: published advisor standing bands are a live trust signal that changes advice weighting without leaking hidden truth**. The purpose is to find out whether this narrower slice of the benchmark works end-to-end through the public tool surface and the 365-day season — not whether the whole farming life works. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Advice and rumours` — advice sources differ in accuracy, published advice omits hidden truth, and rumours carry explicit reliability.
- `lat.md/community-welfare.md#Counterparty reputation` — reputation bands price trust per counterparty and are earned through behavior.

From these documents first, understand how the world, the four-phase clock, the advice/standing contract, and the public tool surface are supposed to work, and what a live trust-weighted advice signal is supposed to guarantee.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Pull advice with `get_advice` and `get_info_network`, read standing with `get_standing`, and vary an advisor's standing to see whether the advice weighting actually changes the recommendation you act on. Confirm no payload reveals the engine's hidden `truth`. The audit is not about whether the farm is broadly profitable; it is about whether standing-weighted advice is live, observable and correct without leaking truth.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Standing contract** — does `standingRating` compute a published advisor standing band from observable behavior?
2. **Advice shaping** — does `advisorAdvice` weight advice by that standing without exposing hidden truth?
3. **Tool surface** — do `get_advice`, `get_info_network` and `get_standing` surface both the band and the advice?
4. **Weighting change** — does changing a standing band actually change the advice weighting, not just the displayed text?
5. **Truth guard** — is the engine's hidden `truth` field absent from every published advice payload?
6. **Reputation link** — does standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?
7. **Decision** — does reweighted advice change a real `plant_field` or `spray_field` work order?
8. **Evidence and settlement** — does the standing band change cash or state through advice, or is it display-only?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `advisorAdvice` is now called by `get_advice`, but `STANDING_WEIGHT` only shapes a qualifier string echoed as `appliedWeighting`, so advice weighting still never changes a line or a decision. Specifically verify:

- `src/farmbench/engine/advisories.ts#advisorAdvice` — find its live callers; the `get_advice` handler (`src/farmbench/tools/registry/info-advice.ts`) calls it, but is the weight actually applied, or is `STANDING_WEIGHT` still only a qualifier string?
- `src/farmbench/engine/advisories.ts#standingRating` — trace its live callers into `src/farmbench/tools/registry/observe.ts` (`get_standing`) and `src/farmbench/tools/registry/info-advice.ts` (`get_advice`); is the band display-only?
- `src/farmbench/tools/registry/observe.ts` — does `get_advice`/`get_info_network` call `advisorAdvice` so standing changes the advice the agent receives?
- `src/farmbench/engine/info-network.ts#adviceObservation` — published advice must omit hidden `truth`; confirm no standing path leaks it.
- `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` — is the counterparty trust band a live settlement signal, not a label?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- `get_advice` and `get_standing` payloads must surface the standing band together with the weighting actually applied; confirm a band change alters a `get_field_status`-visible decision at `--seed 1`, not just a string.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit paid consultations, sensor hardware, or subscription pricing except where standing-weighted advice directly changes them. The lens is whether advisor standing is a live, private trust signal.

## 6. Deliverables

Create a new folder named `prompt_results/agent-extra-readiness/information/advisor-standing-farmer/` under `prompt_results/` (keep it separate from `agent-readiness/`, `agent-sales-readiness/`, and `testing-readiness/` so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and the relevant system contracts, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain (including the caller) or a fixed-seed `--seed 1` dispatcher/script probe showing the observed result.
