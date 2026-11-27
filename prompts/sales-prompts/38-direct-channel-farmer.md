# Prompt: The direct channel farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: CSA/local/food-hub premiums scale with standing under daily capacity, certification gates and packing labour**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/marketing-channels.md` — direct, CSA and food-hub channels and their premiums.
- `lat.md/compliance-trade.md` — certifications and documents that gate a direct channel.
- `lat.md/community-welfare.md#Counterparty reputation` — how buyer standing changes direct terms.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a direct-premium sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this direct-market farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent lists direct channels, builds standing through on-time fulfilment, sells up to the daily capacity, earns a certification gate and checks that packing labour reduced cash. It tries a caller-supplied premium and expects rejection. It does not haul to an elevator or sign forwards. The audit is not about whether the farm is broadly profitable; it is about whether direct-channel premium net of labour is reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — do observation and channel reads expose headline premiums, standing, remaining capacity and gate status?
2. **Premium** — do `directPremiumPct` and `directSalePriceCents` set an engine-derived price the sale settles from?
3. **Capacity** — does `directCapacityRemaining` cap daily sales, with over-capacity attempts rejected?
4. **Labour** — is `directLabourCostCents` deducted as a real cost of packing and delivery?
5. **Standing** — does `directStandingDelta` change observable standing and therefore the next premium?
6. **Certification gates** — does a missing certification block the channel through the dispatcher, citing the enabling tool?
7. **Catalog and tools** — does `src/farmbench/catalog/data/markets/markets.json` load channel definitions that `marketChannelsToolEntries` exposes?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `directPremiumPct` and `directStandingDelta` may be advisory helpers never called by the direct-sale tool, so standing never changes realized premium and capacity or labour never bind. Specifically verify:

- `src/farmbench/engine/direct-channels.ts#directSalePriceCents` — is it the price the sale settles from?
- `src/farmbench/engine/direct-channels.ts#directPremiumPct` — find its live callers and confirm standing drives it.
- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` — is the daily cap enforced on the live sale path?
- `src/farmbench/engine/direct-channels.ts#directLabourCostCents` — is the labour cost posted against cash?
- `src/farmbench/engine/direct-channels.ts#directStandingDelta` — is the change observable and fed back into premium?
- `src/farmbench/catalog/data/markets/markets.json` — are the channel records present and actually loaded into the catalog?
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` — are the channel tools exposed and routed?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit general certification upkeep or community welfare except where a direct sale directly changes them. The lens is whether the standing-scaled premium is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/38-direct-channel-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
