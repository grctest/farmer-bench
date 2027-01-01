# Prompt: The supply-shock-pricing farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md` — how supply shocks are rolled and which markets they are supposed to re-quote.
- `lat.md/catalog-domains.md` — which catalog domain owns the shock definitions and their provenance.
- `lat.md/enterprise-economics.md` — how input cost shocks flow into enterprise margins and net value.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a supply-shock sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this input-cost-aware farm and turning a profit. Use a fixed seed that exercises input-side shocks — `--seed 10` rolls a year-0 fuel rationing shock and `--seed 13` a fertilizer supply spike (seed 1 rolls no fuel or fertilizer shock in years 0–2; pass `supplyShockScenario: { shockId: 'shock-fuel-rationing' }` to arm one deterministically on any seed) — and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches for fuel and fertilizer supply shocks, re-quotes input costs, and adjusts which enterprises to sell and when. It does not run livestock genetics or fancy agronomy — pricing around input shocks is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether shock-adjusted sale value is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — can the agent see active supply shocks and current fuel/fertilizer quotes before committing to a sale?
2. **Shock rolling** — does `rollSupplyShocks` draw seeded shocks from the catalog on a live caller?
3. **Shock record** — does `createSupplyShockRecord` produce a real commodity-specific record with magnitude and duration?
4. **Price multiplier** — does `supplyShockPriceMultiplier` re-quote the affected input, and does it apply only to inputs rather than output commodities?
5. **Rationing** — does `rationedSupplyQuantity` constrain availability, and does that reach a purchase or sale decision?
6. **Input-market wiring** — do `SUPPLIER_PRICE_SHOCK_PROBABILITY` and `SUPPLIER_PRICE_SHOCK_PCT` actually fire on the supplier quote path?
7. **Caller-price rejection** — is a caller-supplied shocked price rejected in favour of the engine-derived quote?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the re-quote landing in cash, receivables, NAV or buyer standing, or is the shock cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the shock catalog may be input-only, so no output-commodity shock ever re-quotes a sale price. Specifically verify:

- `src/farmbench/engine/supply-shocks.ts#rollSupplyShocks`, `#createSupplyShockRecord` — are seeded input-side shocks actually rolled with live callers?
- `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier`, `#rationedSupplyQuantity` — do re-quotes and rationing reach real state, and are output-commodity shocks absent?
- `src/farmbench/catalog/data/supply-shocks/shocks.json` — are the catalog shock entries actually loaded and consumed?
- `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY`, `#SUPPLIER_PRICE_SHOCK_PCT` — do supplier price shocks fire on the live quote path?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit weather-driven agronomy, fertility timing or livestock except where a supply-shock sale directly changes them. The lens is whether input-side supply shocks are live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/supply-shock-pricing-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
