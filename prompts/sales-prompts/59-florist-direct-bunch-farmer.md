# Prompt: The florist-direct-bunch farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: a standing-priced florist direct channel buys daily bunch capacity only at accepted grades, deducts bunching labour, and rejects a caller-supplied price**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/marketing-channels.md#Marketing channels#Direct channels` — headline premiums, daily capacity, labour and standing on direct buyers.
- `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` — how a channel record and its `crop_ids` load into the catalog.
- `lat.md/community-welfare.md#Community and welfare#Counterparty reputation` — how buyer standing changes realized terms.
- `lat.md/compliance-trade.md#Compliance and trade integrity#Certifications` — the gate a direct florist buyer may require.
- `lat.md/crops.md#Crops and soil#Yield and harvest` — what a cut flower lot is before it becomes a sellable bunch.
- `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` — which helper actually settles a graded lot.

Only these documents set the intent; anything a prompt, plan or proposal claims about flowers must be confirmed in catalog data and a live dispatcher route before it is credited.
A mechanic that exists only as a pure helper, a notice or a single doc sentence is a finding to record, not a passing result.
Notice where the docs describe grain or livestock analogues; those are the nearest owners to extend, not evidence that a flower path already works.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a florist-direct bunch sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cut-flower-to-florist farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent cuts stems, bunches them to a dated lot, lists only the grades the florist accepts, sells up to the channel's daily bunch capacity, deducts bunching labour from cash, and watches standing move after each fulfilled or missed delivery. It then attempts the same sale with a forged caller price and an unacceptable grade and expects both to be rejected without minting cash. It does not haul to an elevator or sign a grain forward — bunch-to-florist settlement is the whole edge. The audit is not about whether the farm is broadly profitable; it is about whether florist premium net of labour is reachable, observable and real.

Probe plan and success criteria: run the loop twice under `--seed 1`, once with state-derived inputs and once with forged caller inputs, and diff cash, receivables, NAV, buyer standing and inventory between the runs. The honest run must show a non-zero cash or receivable effect with a matching inventory debit; the forged run must be rejected with a named reason and leave balances unchanged. A tool that only emits a notice, returns `undefined`, or leaves the ledger flat is a failed stage even when the pure helper it cites is correctly implemented. Record each stage as `works`, `advisory-only`, `dead/missing`, or `mint defect`, and attach the exact tool name and observed result.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

Before walking the stages, fix the evidence standard for this lens:

- Every claimed price must trace to a helper with a live caller on the dispatcher sale path, not to a published constant or an observation label.
- Every claimed quantity must trace to a state field that is debited at settlement; a number that appears only in a readout is not a sale.
- Every rejection must name the enabling tool and leave cash, receivables, NAV and standing unchanged.
- Repeat each probe under a second fixed seed and confirm the direction of the result is stable even though the exact quote may differ.

1. **Orientation** — do `buildObservation` and the channel reads expose the cut-flower lots, the florist headline premium, standing, remaining daily bunch capacity, accepted grades, labour minutes per bunch and any certification gate before a sale is attempted?
2. **Accepted grades** — does a bunch lot carry a real grade that the channel accepts, and is an off-grade bunch blocked at the dispatcher rather than priced as a top-grade bunch?
3. **Standing premium** — do `directPremiumPct` and `directSalePriceCents` produce an engine-derived bunch price that the sale actually settles from, with standing scaling the realized premium?
4. **Daily bunch capacity** — does `directCapacityRemaining` cap the number of bunches sold per day, and is an over-capacity attempt rejected rather than silently filled?
5. **Bunching labour** — is `directLabourCostCents` posted against cash as the real cost of cutting, bunching and delivering, and does `DIRECT_LABOUR_CENTS_PER_HOUR` trace to a loaded wage rather than a dead literal?
6. **Standing feedback** — do `directStandingDelta` and `directDeliveryOutcome` derive fulfilment from recorded misses and bookings, so a caller flag cannot manufacture an on-time delivery and the next premium?
7. **Catalog and tool wiring** — does `src/farmbench/catalog/data/markets/markets.json` actually contain a florist channel with a `sunflower_flowers`-style bunch crop id and bunch units, and does `marketChannelsToolEntries` expose and route that channel through the dispatcher?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `directPremiumPct`, `directLabourCostCents` and `directStandingDelta` are pure helpers that may never be called by a live sale tool, so standing, labour and grade never reach realized cash. Specifically verify:

- `src/farmbench/engine/direct-channels.ts#directSalePriceCents` — is this the price a florist bunch sale settles from, or a helper no tool calls?
- `src/farmbench/engine/direct-channels.ts#directPremiumPct` — find its live callers; does standing actually scale the bunch price?
- `src/farmbench/engine/direct-channels.ts#directCapacityRemaining` — is the daily bunch cap enforced on the live sale path, with an explicit over-capacity rejection?
- `src/farmbench/engine/direct-channels.ts#directLabourCostCents`, `#DIRECT_LABOUR_CENTS_PER_HOUR` — is bunching labour debited to cash rather than only displayed?
- `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`, `#directStandingDelta`, `#clampStanding` — is standing rebuilt from state (misses, bookings) and fed into the next premium?
- `src/farmbench/engine/direct-channels.ts#channelPremiumPct` — does a catalog-provided premium normalize into the engine quote, or stay a label?
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` — are the florist channel tools actually exposed and routed by the dispatcher?
- `src/farmbench/catalog/data/markets/markets.json` — inspect the channel list: it carries `florist_direct` and `flower_cull` alongside `direct_local`, `direct_csa` and `food_hub`, with `cut_flowers`/`sunflower_flowers` crop ids, a `bunch` capacity unit and accepted `florist_a`/`florist_b`/`florist_c` (and `cull`) grades. Confirm each flower channel is routed by a live tool, and record any silent fallback or missing grade/unit as a finding rather than inventing a symbol.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — confirm a graded flower lot's payable price is the lower of booked value and the engine quote, so a caller cannot price a rejected grade.
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` — confirm attempted caller prices are reported as ignored and the engine quote is used.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.
- Confirm caller-supplied prices are rejected and the engine-derived quote is used.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do sale opportunities, grade outcomes and buyer terms surface with enabling tools before the sale is made?

Cross-cutting checks that apply to every bullet above:

- For each cited symbol, search all of `src/farmbench/` and list every caller; zero callers is a high-severity defect, and a caller only in a doc, test or advisory notice is also a defect.
- Check for duplicate or forked implementations of the same quote or grade math: two tables or two price paths mean one of them will drift.
- Confirm the sale tool derives quantity, grade and price from state, and that any caller-supplied alias is reported as ignored rather than silently accepted.
- Confirm the nightly drivers (the market system, financial lifecycle, waste system and value-added processing as this lens requires) run on the same clock the sale reads, so a dated lot never settles against a stale close.
- Note any place where a missing flower-specific record causes a silent fallback (default grade, generic unit, flat price) instead of a hard rejection; silent fallbacks are the primary mint risk in this lens.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit grain drying, elevator grading or general certification upkeep except where a florist bunch sale directly changes them. Do not treat a catalog channel label or an advisory premium helper as a settlement; only a traced cash, receivable, NAV or buyer-standing effect passes. The lens is whether the standing-scaled florist premium, bunch capacity, accepted grades and labour are live, observable and correctly settled.

Treat an advisory-only helper, a notice-only tool, a silent default and a caller-supplied price as four distinct defect classes; rank each separately in the findings file. A fix that only adds documentation or a new observation field does not close a finding unless a live sale path consumes it.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/59-florist-direct-bunch-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result. Where flower-specific wiring is absent, name the nearest verified source owner and describe the missing channel, crop id, unit or grade record as a finding rather than fabricating a symbol.

The `README.md` index must link each stage document and the findings file, and each stage document must state the exact probe command, the fixed seed, the observed ledger delta and the source symbols inspected. A finding is not complete until it either names the file/symbol pair with its live-caller chain or quotes the fixed-seed dispatcher result that demonstrates the defect.
