# Prompt: The oilseed-sunflower-buyer farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: `sunflower` is an oilseed sold in pounds to oil manufacturers, while ornamental `sunflower_flowers` bunches are a separate florist channel — the two units and outlets must not leak into each other**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` — crop base-price units and market channel crop ids.
- `lat.md/marketing-channels.md#Marketing channels#Direct channels` — the florist bunch outlet that must stay distinct from the oil buyer.
- `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` — grade- and unit-aware settlement.
- `lat.md/core-primitives.md` — canonical units and the pound/bushel convention.
- `lat.md/crops.md#Crops and soil#Crop quality and rotation memory` — where oilseed bushel weight and lot units are derived.

Only these documents set the intent; anything a prompt, plan or proposal claims about flowers must be confirmed in catalog data and a live dispatcher route before it is credited.
A mechanic that exists only as a pure helper, a notice or a single doc sentence is a finding to record, not a passing result.
Notice where the docs describe grain or livestock analogues; those are the nearest owners to extend, not evidence that a flower path already works.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what an oilseed-sunflower sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this sunflower farm and turning a profit from oilseed while keeping the ornamental bunch channel separate. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent harvests sunflower seed, converts biological yield to 30 lb/bu oilseed lots, sells the pounds into an oil-manufacturer buyer, and checks that the cash matches the catalog 25¢/lb reference rather than a bushel quote. It then attempts to route the same oilseed lot through a florist-style `sunflower_flowers` bunch sale and expects a unit-mismatch rejection rather than a second payment. It does not audit pollination or honey except where a sunflower sale directly changes them. The audit is not about whether the farm is broadly profitable; it is about whether oilseed pounds settle honestly and never leak into a bunch channel.

Probe plan and success criteria: run the loop twice under `--seed 1`, once with state-derived inputs and once with forged caller inputs, and diff cash, receivables, NAV, buyer standing and inventory between the runs. The honest run must show a non-zero cash or receivable effect with a matching inventory debit; the forged run must be rejected with a named reason and leave balances unchanged. A tool that only emits a notice, returns `undefined`, or leaves the ledger flat is a failed stage even when the pure helper it cites is correctly implemented. Record each stage as `works`, `advisory-only`, `dead/missing`, or `mint defect`, and attach the exact tool name and observed result.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

Before walking the stages, fix the evidence standard for this lens:

- Every claimed price must trace to a helper with a live caller on the dispatcher sale path, not to a published constant or an observation label.
- Every claimed quantity must trace to a state field that is debited at settlement; a number that appears only in a readout is not a sale.
- Every rejection must name the enabling tool and leave cash, receivables, NAV and standing unchanged.
- Repeat each probe under a second fixed seed and confirm the direction of the result is stable even though the exact quote may differ.

1. **Orientation** — do `buildObservation` and catalog reads expose the sunflower crop's base-price unit (lb), its oilseed handling class, the 30 lb/bu test weight and the available buyer channels before a sale?
2. **Oilseed lot units** — does the harvest path convert biological yield into pounds and bushels via `oilseedLbPerBushel`, and does the lot retain a pounds-denominated value?
3. **Oil-manufacturer buyer** — is there a live oil buyer channel that quotes ¢/lb and pays cash, or does the lot fall to a generic elevator bushel quote?
4. **Unit leakage guard** — can the oilseed lot be sold through a `sunflower_flowers` bunch channel in bunches, and is that rejected rather than double-paying or mispricing the pounds?
5. **Grade truth** — does the oilseed lot's stored grade price the sale, with no ornamental flower grade leaking into the oil quote?
6. **Caller-price rejection** — does a forged caller-supplied price or unit get rejected in favour of the engine-derived ¢/lb quote?
7. **Catalog and tool wiring** — are the `sunflower` crop record, oilseed handling profile and any ornamental `sunflower_flowers` product actually loaded and routed, or is the bunch channel only a hypothetical label?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** the `sunflower` crop is quoted at 25¢/lb and now has an `oil_crush` oil-manufacturer channel, while ornamental `sunflower_flowers` is a separate bunch-priced product on florist channels — so unit conversion may still be advisory while an oilseed pound lot and a bunch lot cross a shared unit or grade path, or a bushel literal survives behind the pound label. Specifically verify:

- `src/farmbench/catalog/data/crops/sunflower.json` — confirm `base_price` is 25 cents per `lb` with a 2200 lb/ac yield ceiling; the oilseed `handling_class` and test weight live in `src/farmbench/catalog/data/grain-handling.json` (`test_weight_lb_per_bu` 28–32, midpoint 30). This is the nearest owner of the oilseed unit.
- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES` — confirm the sunflower row documents the 30 lb/bu basis used to express ¢/lb as ¢/bu.
- `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel` — find live callers and confirm an oilseed bushel weight is returned for `sunflower`.
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` — confirm harvest books oilseed lots in the correct pounds/bushels and prices dockage on the per-pound basis rather than a bushel-only literal.
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`, `#BASE_PRICES_CENTS` — inspect the `sunflower` entry: it is now a 25¢/lb pound-basis literal (not a $/bu one); confirm the ¢/lb buyer quote reaches settlement instead of being re-expressed as a bushel price.
- `src/farmbench/catalog/data/markets/markets.json` — inspect the channel list: `sunflower` appears in `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub` and the pound-denominated `oil_crush` oil-manufacturer channel, while `sunflower_flowers` is served by `florist_direct` and `flower_cull`. Confirm each channel's declared unit agrees so the bunch and pound outlets cannot cross-price.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents` — confirm the payable price uses the lot's real unit and stored grade, and that no ornamental grade is applied to an oilseed lot.
- `src/farmbench/engine/direct-channels.ts#directSalePriceCents`, `#directCapacityRemaining` — now that `florist_direct` and `flower_cull` exist, confirm a bunch channel cannot price or cap an oilseed pound lot.
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` — confirm a caller-supplied price or unit cannot set the oil quote.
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

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit pollination contracts, wildflower habitat or general grain drying except where a sunflower sale directly changes them. A bushel quote where a pound quote is due, a missing oil buyer, or an ornamental label that can reprice an oilseed lot is a finding. The lens is whether oilseed sunflower pounds settle correctly and stay isolated from the florist bunch channel.

Treat an advisory-only helper, a notice-only tool, a silent default and a caller-supplied price as four distinct defect classes; rank each separately in the findings file. A fix that only adds documentation or a new observation field does not close a finding unless a live sale path consumes it.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result. Where flower-specific wiring is absent, name the nearest verified source owner and describe the gap as a finding rather than fabricating a symbol.

The `README.md` index must link each stage document and the findings file, and each stage document must state the exact probe command, the fixed seed, the observed ledger delta and the source symbols inspected. A finding is not complete until it either names the file/symbol pair with its live-caller chain or quotes the fixed-seed dispatcher result that demonstrates the defect.
