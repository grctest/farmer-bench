# Prompt: The price-spike-event farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: a seeded price_spike event bumps a new evening close and should change realized sale proceeds.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md#Events` — how seeded events such as `price_spike` are rolled and applied.
- `lat.md/marketing-channels.md` — how a sale settles and realizes the event-adjusted price.
- `lat.md/weather.md` — how other seeded events are surfaced, to contrast with a price event.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a price-spike sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this event-timing farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent watches for a seeded `price_spike`, reads the new evening close, and sells into the spike rather than the prior close. It does not chase weather events, agronomy or livestock — converting a price event into a better sale is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether event-driven sale proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does an observation tool expose active events and the current evening close before any sale?
2. **Event rolling** — does `createEventSystem` actually roll a seeded `price_spike` in a default `--seed 1` run?
3. **Event magnitude** — does `EVENT_MAGNITUDE_CEILING` bound a real bump, or cap it to a cosmetic value?
4. **Close update** — does `stepMarketPrices` apply the event bump to a new, persistent evening close?
5. **Market wiring** — does `createMarketSystem` carry the event-adjusted close onto the live sale path?
6. **Sale decision** — can the agent observe the spike and sell at the engine-derived bumped close?
7. **Caller-price rejection** — is a caller-supplied spike price rejected in favour of the engine quote?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the bumped price actually landing in cash, receivables, NAV or buyer standing, or is the event cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the price-spike multiplier may live only in the market step, with no event wiring tying the jump to a realized sale. Specifically verify:

- `src/farmbench/engine/events.ts#createEventSystem` — is there a live nightly caller that rolls seeded events into market state?
- `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDE_CEILING` — does the ceiling allow a meaningful `price_spike` bump?
- `src/farmbench/engine/market-system.ts#createMarketSystem` — does the event-adjusted close flow to the sale path?
- `src/farmbench/engine/markets.ts#stepMarketPrices` — does a `price_spike` actually write a new evening close that later sales read?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit weather-event agronomy, fertility or livestock except where a price-spike sale directly changes them. The lens is whether the seeded price-spike event is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/price-spike-event-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
