# Prompt: The seasonal-price-path farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: seeded mean-reverting seasonal price path with pre-harvest and harvest pulses determines when a sale pays.** The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md#Markets and prices` — how seeded evening closes, mean reversion and seasonal pulses are meant to behave.
- `lat.md/marketing-channels.md` — how grain is sold and realized proceeds settle through the public tool surface.
- `lat.md/validity.md` — what counts as a real, probe-backed sale effect versus a cosmetic one.
- `lat.md/catalog-domains.md` — which catalog domains own base prices and volatility and how provenance is expressed.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a seasonal-price-path sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this price-timing farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the seeded evening-close path, identifies the pre-harvest and harvest pulses, and sells into the strongest realized close rather than a fixed day-count rule. It does not chase yield agronomy or livestock — sale timing against the seasonal path is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether pulse-timed sale proceeds are reachable, observable and real.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does a price-observation tool expose the seeded price path and current evening close before any sale is attempted?
2. **Seeded daily path** — does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed across repeated runs?
3. **Seasonal factor** — does `seasonalMarketFactor` actually place pre-harvest and harvest pulses into the quoted close on the documented days?
4. **Price profile state** — does `createMarketState` carry base price and volatility from catalog provenance, or from hard-coded constants?
5. **Market system wiring** — does `createMarketSystem` have a live nightly caller that steps prices every day of the season?
6. **Timing decision** — can the agent observe a pulse and place a sale whose realized close is the engine quote, not a passed-in number?
7. **Caller-price rejection** — does a forged caller-supplied price get rejected in favour of the engine-derived quote?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** volatility bands (`COMMON_DAILY_VOLATILITY`/`CROP_DAILY_VOLATILITY` in `markets.ts`) are code-literal constants with no provenance register; base prices now load from the crop catalog into `createMarketState` (`scenario.ts`) with `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` only as the fallback, so the remaining unproven part is the volatility calibration. Specifically verify:

- `src/farmbench/engine/markets.ts#seasonalMarketFactor`, `#stepMarketPrices`, `#createMarketState`, `#marketPrice` — do seeded seasonality and pulses reach a real evening close?
- `src/farmbench/engine/market-system.ts#createMarketSystem` — is there a live nightly caller that steps prices on every simulated day?
- `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS`, `#DEFAULT_PRICE_PROFILES` — do base prices and volatility carry catalog provenance or are they hard-coded (the named suspect seam)?
- `src/farmbench/catalog/markets.ts` — is a catalog price domain actually wired into engine quotes, or is it dead data?
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop agronomy, livestock or machinery except where a seasonal-price sale directly changes them. The lens is whether the seeded seasonal price path is live, observable and correctly settled.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result.
