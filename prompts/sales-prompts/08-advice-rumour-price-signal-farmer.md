# Prompt: The advice-rumour-price-signal farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: noisy advice and rumours with published accuracy, bias and lag should improve sale timing.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md` — how advice sources and rumours are meant to inform decisions.
- `lat.md/events-markets.md` — how information signals relate to price moves and sale timing.
- `lat.md/community-welfare.md` — how neighbours and information networks shape available signals.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what an advice-driven sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this information-led farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads published advice and seeded briefing rumours, weighs their accuracy, bias and lag, and times a sale accordingly. It does not run agronomy or livestock — converting noisy information into a better sale is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether advice-driven sale proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — can the agent see available advice sources and their published accuracy before any sale?
2. **Source table** — does `PUBLISHED_ADVICE_SOURCES` carry real accuracy, bias and lag values?
3. **Advice observation** — does `adviceObservation` produce a seeded noisy signal with the documented bias and lag?
4. **Rumour reliability** — does `RUMOUR_RELIABILITY` apply published bands, and does `seededBriefingRumours` actually emit them on a live path?
5. **Tool exposure** — do `infoAdviceToolEntries` and `infoValueToolEntries` register reachable tools that surface these signals?
6. **Signal-to-sale** — can the agent act on a signal and realize a different sale price?
7. **Caller-price rejection** — is a caller-supplied signal price rejected in favour of the engine-derived quote?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the information advantage landing in cash, receivables, NAV or buyer standing, or is the advice layer cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** published accuracy, bias and lag now move a sale price only inside `ADVICE_SALE_PRICE_CAP_BPS`, so the seam is whether a delivered signal actually reaches the executed sale. Specifically verify:

- `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`, `#adviceObservation` — do published accuracy, bias and lag drive a live signal with callers?
- `src/farmbench/engine/info-network.ts#RUMOUR_RELIABILITY`, `#seededBriefingRumours` — do seeded rumours reach the agent with real reliability bands?
- `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` — is the advice tool actually registered and reachable through the dispatcher?
- `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` — is the information-value tool reachable, or advisory-only with no sale effect?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit community disputes, fertility or livestock except where an advice-driven sale directly changes them. The lens is whether noisy advice and rumours are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/advice-rumour-price-signal-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
