# Prompt: The biogas-revenue farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: herd-size and power-gated digester pays flat annual revenue with digestate returned to soil**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — diversified energy enterprises, digester capital and annual revenue.
- `lat.md/environmental-systems.md#Manure storage and valorization` — manure feedstock and digestate return.
- `lat.md/land-water.md#Farm utilities` — power availability that gates the digester.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a biogas revenue sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this digester farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent builds a digester once the herd is large enough and power is available, routes manure into it, collects annual biogas revenue and returns digestate to fields. It checks that the herd/power gates and digestate effects are real, not notices. The audit is not about whether the farm is broadly profitable; it is about whether biogas value flow is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does `buildObservation` surface herd size, power state, digester status and revenue terms?
2. **Build gate** — `buildDigester`: do herd size and `powerAvailable` actually gate construction?
3. **Feedstock** — does manure move into the digester in state, and does herd size change output?
4. **Revenue** — `settleBiogasRevenue`: is annual revenue posted to cash/receivables, and is it flat?
5. **Resale share** — `DIVERSIFIED_RESALE_SHARE`: is it applied to digester disposal in a real sale?
6. **Digestate** — `applyDigestate`: does returned digestate change soil nutrient state?
7. **Tools and price** — call `diversificationToolEntries` entries through the dispatcher; confirm a caller-supplied price is rejected and the engine-derived quote is used.
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `buildDigester`, `settleBiogasRevenue`, `applyDigestate` and `DIVERSIFIED_RESALE_SHARE` may be advisory valuation helpers, with flat annual cash independent of herd and no real soil effect from digestate. Specifically verify:

- `src/farmbench/engine/diversified-enterprises.ts#buildDigester`, `#settleBiogasRevenue`, `#applyDigestate`, `#DIVERSIFIED_RESALE_SHARE` — find live callers for each and confirm settlement.
- `src/farmbench/engine/power-system.ts#powerAvailable` — does the power gate block a digester in live state?
- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` — are build and settlement tools exposed and reachable?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit solar/wind contracts, net metering or general manure storage except where a biogas sale directly changes them. The lens is whether biogas revenue is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/55-biogas-revenue-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
