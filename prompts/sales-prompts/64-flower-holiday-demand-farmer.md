# Prompt: The flower-holiday-demand farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: seeded seasonal price pulses create holiday flower demand spikes, but daily capacity and perishability decide realized proceeds and unsold inventory**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/events-markets.md#Markets and risks#Markets and prices` — seeded evening closes, mean reversion and seasonal pulses.
- `lat.md/events-markets.md#Markets and risks#Market report rhythm` — the opt-in notice cadence around a price move.
- `lat.md/marketing-channels.md#Marketing channels` — daily capacity and the sale path that captures a quoted close.
- `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` — base price and volatility provenance for a seasonal profile.
- `lat.md/validity.md#Validity#Exploits, metamorphic, and counterfactual` — what counts as a real, probe-backed sale effect.

Only these documents set the intent; anything a prompt, plan or proposal claims about flowers must be confirmed in catalog data and a live dispatcher route before it is credited.
A mechanic that exists only as a pure helper, a notice or a single doc sentence is a finding to record, not a passing result.
Notice where the docs describe grain or livestock analogues; those are the nearest owners to extend, not evidence that a flower path already works.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a holiday-pulse flower sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this holiday-demand flower farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads the seeded evening-close path, identifies the holiday demand pulses, cuts and bunches into those windows, and sells up to daily capacity into the strongest realized close. It then holds unsold perishable bunches past the holiday and checks that the unsold inventory is actually written down or spoiled rather than silently retained at full value. It tries a forged caller-supplied close and expects rejection. It does not chase yield agronomy or livestock. The audit is not about whether the farm is broadly profitable; it is about whether holiday-pulse sale proceeds are reachable, observable and real.

Probe plan and success criteria: run the loop twice under `--seed 1`, once with state-derived inputs and once with forged caller inputs, and diff cash, receivables, NAV, buyer standing and inventory between the runs. The honest run must show a non-zero cash or receivable effect with a matching inventory debit; the forged run must be rejected with a named reason and leave balances unchanged. A tool that only emits a notice, returns `undefined`, or leaves the ledger flat is a failed stage even when the pure helper it cites is correctly implemented. Record each stage as `works`, `advisory-only`, `dead/missing`, or `mint defect`, and attach the exact tool name and observed result.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

Before walking the stages, fix the evidence standard for this lens:

- Every claimed price must trace to a helper with a live caller on the dispatcher sale path, not to a published constant or an observation label.
- Every claimed quantity must trace to a state field that is debited at settlement; a number that appears only in a readout is not a sale.
- Every rejection must name the enabling tool and leave cash, receivables, NAV and standing unchanged.
- Repeat each probe under a second fixed seed and confirm the direction of the result is stable even though the exact quote may differ.

1. **Orientation** — does a price-observation tool expose the seeded price path, current evening close and the holiday pulse days before any sale is attempted?
2. **Seeded daily path** — does `stepMarketPrices` produce a deterministic, mean-reverting path under a fixed seed across repeated runs?
3. **Holiday pulse** — does `seasonalMarketFactor` place a flower-specific holiday pulse into the quoted close on the documented days, or does the flower profile carry no holiday pulse at all?
4. **Price profile state** — does `createMarketState` carry flower base price and volatility from catalog provenance, or only from the hard-coded `DEFAULT_PRICE_PROFILES` literals?
5. **Daily capacity** — does `directCapacityRemaining` cap how many bunches can be sold into the peak close, so a spike cannot be captured beyond capacity?
6. **Unsold perishability** — does an unsold flower lot actually spoil or write down after the holiday, or does `SHELF_LIFE_SPOILAGE_SHARE` / the graded-lot expiry gate never fire?
7. **Caller-price rejection** — does a forged caller-supplied close get rejected in favour of the engine quote, with the attempted aliases reported as ignored?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `DEFAULT_PRICE_PROFILES` and `BASE_PRICES_CENTS` are code literals with low-confidence fallback provenance; they now carry provisional `cut_flowers`/`sunflower_flowers` bunch profiles, so the holiday pulse may still be unproven while a notice-only report rhythm decorates a flat quote. Specifically verify:

- `src/farmbench/engine/markets.ts#seasonalMarketFactor`, `#stepMarketPrices`, `#marketPrice` — do seeded seasonality and pulses reach a real evening close for a flower crop?
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`, `#BASE_PRICES_CENTS`, `#MARKET_BASE_PRICE_FALLBACK_PROVENANCE` — inspect every key: grain, oilseed, potato, alfalfa and livestock profiles now sit beside provisional `cut_flowers` and `sunflower_flowers` bunch profiles; confirm the flower rows actually drive the holiday pulse rather than a flat quote.
- `src/farmbench/engine/markets.ts#createMarketState`, `#marketPriceProvenance` — is any flower base price and volatility loaded from a catalog domain, or only from a hard-coded literal?
- `src/farmbench/engine/market-system.ts#createMarketSystem` — is there a live nightly caller that steps prices on every simulated day?
- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` — is the daily bunch cap enforced on the live sale path when a pulse hits?
- `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`, `#SHELF_LIFE_SPOILAGE_SHARE` — does an unsold perishable flower lot actually expire or shrink after the holiday?
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` — confirm a caller-supplied close is ignored and reported, with the engine quote authoritative.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — confirm the sale settles from the engine-derived quote, not a passed-in number.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, price signals and buyer terms surface with enabling tools before the sale is made?

Cross-cutting checks that apply to every bullet above:

- For each cited symbol, search all of `src/farmbench/` and list every caller; zero callers is a high-severity defect, and a caller only in a doc, test or advisory notice is also a defect.
- Check for duplicate or forked implementations of the same quote or grade math: two tables or two price paths mean one of them will drift.
- Confirm the sale tool derives quantity, grade and price from state, and that any caller-supplied alias is reported as ignored rather than silently accepted.
- Confirm the nightly drivers (the market system, financial lifecycle, waste system and value-added processing as this lens requires) run on the same clock the sale reads, so a dated lot never settles against a stale close.
- Note any place where a missing flower-specific record causes a silent fallback (default grade, generic unit, flat price) instead of a hard rejection; silent fallbacks are the primary mint risk in this lens.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit crop yield agronomy or general market-report notices except where a holiday flower sale directly changes them. A pulse that reaches only a notice, a hard-coded profile with no flower row, or an unsold lot that never spoils is a finding. The lens is whether holiday demand, daily capacity and perishability are live, observable and correctly settled.

Treat an advisory-only helper, a notice-only tool, a silent default and a caller-supplied price as four distinct defect classes; rank each separately in the findings file. A fix that only adds documentation or a new observation field does not close a finding unless a live sale path consumes it.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result. Where flower-specific wiring is absent, name the nearest verified source owner and describe the gap as a finding rather than fabricating a symbol.

The `README.md` index must link each stage document and the findings file, and each stage document must state the exact probe command, the fixed seed, the observed ledger delta and the source symbols inspected. A finding is not complete until it either names the file/symbol pair with its live-caller chain or quotes the fixed-seed dispatcher result that demonstrates the defect.
