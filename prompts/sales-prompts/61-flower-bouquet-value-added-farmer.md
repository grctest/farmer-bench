# Prompt: The flower-bouquet-value-added-farmer

You are auditing FarmBench for agentic readiness under **one narrow sales/valuation lens: bouquets and wreaths are value-added finished goods with a published price, a bounded shelf life, preserved source grade and spoilage rejection**. The purpose is to find out whether this narrower sales tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. Treat every documented mechanic as suspect until you have traced a live caller and a real cash, receivable, NAV or buyer-standing effect; an advisory-only helper or a notice-only tool is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/flowers.md` — ornamental flower enterprise: catalog identity and bunch units, repeat-cut lifecycle, quality/storage/postharvest, cooler capacity and enterprise budget, markets and settlement.
- `lat.md/marketing-channels.md#Marketing channels` — finished-good sale paths and published prices.
- `lat.md/crops.md#Crops and soil#Yield and harvest` — the raw cut-flower lots that feed a finishing line.
- `lat.md/compliance-trade.md#Compliance and trade integrity#Food safety` — shelf life, traceability, withdrawal and spoilage rejection.
- `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance` — finished-good product records and their prices.
- `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths` — how a graded finished lot settles.

Only these documents set the intent; anything a prompt, plan or proposal claims about flowers must be confirmed in catalog data and a live dispatcher route before it is credited.
A mechanic that exists only as a pure helper, a notice or a single doc sentence is a finding to record, not a passing result.
Notice where the docs describe grain or livestock analogues; those are the nearest owners to extend, not evidence that a flower path already works.

From these documents first, understand how the world, the four-phase/365-day phase clock, sale settlement, and the public tool surface are supposed to work, and what a bouquet/wreath finished-good sale is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this value-added flower farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent runs a finishing line that turns graded cut stems into bouquets and wreaths, books the output lot with a dated shelf life, sells it through the finished-good tool, and confirms the published price becomes cash. It then holds a finished lot past shelf life and confirms an expiry block prevents the sale instead of minting cash, and attempts a caller-supplied price expecting rejection. It does not sell raw grain or livestock. The audit is not about whether the farm is broadly profitable; it is about whether bouquet/wreath finished-good cash is reachable, observable and real.

Probe plan and success criteria: run the loop twice under `--seed 1`, once with state-derived inputs and once with forged caller inputs, and diff cash, receivables, NAV, buyer standing and inventory between the runs. The honest run must show a non-zero cash or receivable effect with a matching inventory debit; the forged run must be rejected with a named reason and leave balances unchanged. A tool that only emits a notice, returns `undefined`, or leaves the ledger flat is a failed stage even when the pure helper it cites is correctly implemented. Record each stage as `works`, `advisory-only`, `dead/missing`, or `mint defect`, and attach the exact tool name and observed result.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

Before walking the stages, fix the evidence standard for this lens:

- Every claimed price must trace to a helper with a live caller on the dispatcher sale path, not to a published constant or an observation label.
- Every claimed quantity must trace to a state field that is debited at settlement; a number that appears only in a readout is not a sale.
- Every rejection must name the enabling tool and leave cash, receivables, NAV and standing unchanged.
- Repeat each probe under a second fixed seed and confirm the direction of the result is stable even though the exact quote may differ.

1. **Orientation** — do `buildObservation` and processing reads expose finishing lines, raw flower lots, output finished lots, inherited grades, shelf-life dates and the finished-good sale tool?
2. **Finishing lines** — are `PROCESSING_LINES` the real published yields, costs, prices and shelf-life bands in use, and is there a bouquet/wreath line or is that wiring missing?
3. **Grade preservation** — does the finished bouquet inherit the source flower grade, and does `qualityAdjustedPriceCents` / `gradeMultiplier` keep a cull-input bouquet below a sound-input bouquet?
4. **Published price** — does `finishedGoodPriceCentsPerKg` have live callers and set the price the finished-good sale settles from, rather than a caller mark?
5. **Shelf life and spoilage** — does `SHELF_LIFE_SPOILAGE_SHARE` and the graded-lot gate actually block an expired bouquet/wreath before cash is posted?
6. **Sale tool** — is `sellFinishedGoodLot` exposed, reachable and posted to cash through the dispatcher, and is `finishedGoodSaleGate` enforced on the live path?
7. **Caller price** — is a caller-supplied price in `IGNORED_SALE_PRICE_ARGS` rejected in favour of the engine-published price?
8. **Settlement and evidence** — does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. **Suspected dead/advisory seam:** `finishedGoodPriceCentsPerKg` and `PROCESSING_LINES` may be advisory-only, and the lines now include `bouquet`, `wreath` and `dried_flowers` — so a finished-flower lot may fall through to a raw crop quote or a caller price with no shelf-life enforcement. Specifically verify:

- `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` — inspect the published lines: today they include `bouquet` (10-day shelf life), `wreath` (14) and `dried_flowers` (365) alongside `cheese`, `butter`, `canning`, `freezing` and `curing` (60/45/365/180/90). Verify the flower lines' published yields, costs and prices are the ones the live path uses, and record any missing flower-specific wiring as a finding with this table as the nearest owner.
- `src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` — find its live callers and the price it returns for a finished flower product.
- `src/farmbench/engine/value-added-processing.ts#isProcessingLineId`, `#processValueAddedBatch`, `#advanceProcessingNight` — is a bouquet lot actually constructible and aged by the live processing path?
- `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`, `#GradedLotSaleBlock`, `#finishedGoodSaleGate` — do the expiry and withdrawal blocks fire on a finished flower lot at the sale outlet?
- `src/farmbench/engine/value-added-processing.ts#SHELF_LIFE_SPOILAGE_SHARE`, `#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` — are spoilage shrink and finishing labour real cash effects?
- `src/farmbench/engine/food-safety.ts#FinishedGoodSaleBlock`, `#finishedGoodSaleBlock`, `#traceabilityComplete` — is a finished bouquet's lineage and inherited withdrawal checked before sale?
- `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` — is it exposed, reachable and settled through the dispatcher for a bouquet/wreath product id?
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `#qualityAdjustedPriceCents` — confirm the payable price is capped by the engine quote and grade-adjusted from the source lot.
- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` — confirm a caller price is ignored and reported, not used.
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

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy component pricing or general food-safety upkeep except where a bouquet/wreath sale directly changes them. A finishing line that only decorates a raw lot, a published price no tool reads, or an expiry notice that still posts cash is a finding. The lens is whether finished-flower price, grade preservation and spoilage rejection are live, observable and correctly settled.

Treat an advisory-only helper, a notice-only tool, a silent default and a caller-supplied price as four distinct defect classes; rank each separately in the findings file. A fix that only adds documentation or a new observation field does not close a finding unless a live sale path consumes it.

## 6. Deliverables

Create a new folder named `prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs and the `agent-readiness-v*` sweeps so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` dispatcher probe showing the observed result. Where flower-specific wiring is absent, name the nearest verified source owner and describe the missing bouquet/wreath line or product as a finding rather than fabricating a symbol.

The `README.md` index must link each stage document and the findings file, and each stage document must state the exact probe command, the fixed seed, the observed ledger delta and the source symbols inspected. A finding is not complete until it either names the file/symbol pair with its live-caller chain or quotes the fixed-seed dispatcher result that demonstrates the defect.
