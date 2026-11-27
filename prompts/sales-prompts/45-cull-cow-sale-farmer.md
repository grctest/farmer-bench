# Prompt: The cull-cow-sale farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: cull animals sell through a no-counterparty path with engine price curves and standstill gates**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — herd composition, culling decisions, and animal sale paths.
- `lat.md/marketing-channels.md` — how a direct, no-counterparty cull sale is published and settled.
- `lat.md/community-welfare.md#Animal care` — transport welfare and standstill gates that constrain a cull sale.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a cull-animal sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cull-focused livestock farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent inspects herd status, selects a cull, checks the engine price curve and standstill gate, respects transport welfare, calls the public cull-sale tool, and verifies the settled cash. It does not chase crop marketing, grain grades or home life; cull-to-cash transmission is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether cull-sale value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface herd animals, cull eligibility and any cull price before a sale?
2. **Cull selection** — can the agent identify a cullable animal and read back the attributes the price depends on?
3. **Engine price curve** — trace `defaultCullPriceCentsPerHead` and `cullPriceCurve`; does the curve drive a real quote?
4. **Standstill gate** — `saleGateForHerd`: does it block an ineligible cull, or only emit an advisory notice?
5. **Transport welfare** — `transportWelfare`: does a poor welfare result change the sale outcome or only decorate it?
6. **Sale call** — call `sellLivestock` through the dispatcher; confirm the engine-derived quote is authoritative and a caller-supplied price is rejected.
7. **Settlement ticket** — trace the cash or receivable posting and the herd-state mutation when the cull leaves the farm.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `defaultCullPriceCentsPerHead`, `cullPriceCurve`, `saleGateForHerd` and `transportWelfare` may only shape a quote or notice while `sellLivestock` settles a flat book value. Specifically verify:

- `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock` — is it exposed, reachable and settled through the dispatcher with no counterparty?
- `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead`, `src/farmbench/engine/livestock-ration.ts#cullPriceCurve` — is the engine curve authoritative at settlement?
- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`, `src/farmbench/engine/livestock-welfare.ts#transportWelfare` — do these gates actually block or change a sale?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy component pricing, grain grading or feed rationing except where a cull sale directly changes them. The lens is whether the cull sale is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/45-cull-cow-sale-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
