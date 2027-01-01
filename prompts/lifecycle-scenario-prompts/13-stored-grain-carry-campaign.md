# Prompt: The stored-grain carry campaign farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-month lifecycle campaign: a farmer dries and stores grain at harvest, monitors it through the winter, and chooses when to sell against basis, carry and quality risk**. The purpose is to find out whether the stored-grain carry path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Crop quality and rotation memory` — grain quality, heat damage, fungus and storage risk.
- `lat.md/environmental-systems.md#Environmental readiness integration` — aeration, hot spots and storage alerts.
- `lat.md/marketing-channels.md#Advice-led spot decisions` and `#Elevator and freight` — market basis and hauling.
- `lat.md/events-markets.md#Markets and prices` — seasonal price/basis path and storage economics.
- `lat.md/crop-operations.md#Hauling and storage` — storage movement and bin handling.
- `lat.md/crop-operations.md#Valuation and moisture` — moisture discount and shrinkage.

From these documents first, understand how a stored lot's quality, weight and value evolve month by month and what the farmer can do to protect it.

## 2. Adopt the persona

Adopt the perspective of an AI agent holding a harvest lot through the winter. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. After harvest, choose drying/aeration, place the lot in a bin, monitor it for months, manage insects/moisture/hot spots, and choose to sell in the fall, winter or spring. Track quality, shrink, storage cost and sale proceeds for each lot.

## 3. Trace the multi-month operational loop

Walk each stage across the carry and check whether the decisions actually change outcome (not notice-only):

1. **Orientation** — does the agent see the lot's moisture, test weight, damage, storage location and current value?
2. **Drying and bin entry** — does drying, aeration and bin entry set the quality clock rather than treating storage as a free box?
3. **Monthly quality drift** — does the Night pass advance moisture, temperature, insects and mycotoxin/hotspot risk according to the stored conditions?
4. **Aeration control** — can the agent turn aeration on/off based on the day's equilibrium moisture, with real fan cost and risk reduction?
5. **Inspection and remediation** — do bin checks, cleaning and Baits/probe actions change the risk before a hot spot becomes a loss?
6. **Storage cost and shrink** — does each month carry a real storage/handling cost and weight loss?
7. **Sell timing** — can the agent compare the current basis/carry against storage cost and decide when to sell, with the sale price reflecting current quality?
8. **Contract/position interaction** — does an existing forward contract or hedge change the decision, and is the lot hedged/pledged status respected?
9. **Price/quality shock** — what happens if a wet autumn or storage mishap destroys the carry thesis; can the agent cut losses honestly?
10. **Evidence** — does a fixed-seed carry exercise produce month-by-month quality/cost/price outcomes that differ from selling at harvest, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether storage, drying and quality drift are wired to the marketing decision. Specifically verify:

- `src/farmbench/engine/drying.ts` — drying, aeration and heat/moisture equilibrium
- `src/farmbench/engine/storage-logistics.ts#validAerationEquilibriumPct`, `#expireAerationEquilibria`, `#storageAirForDay`, `#advanceStoragePestsNight`, `#grainStorageHandlingCostCents`, `#storageQualityAtBinEntry`
- `src/farmbench/engine/crop-quality.ts` — quality decay, mycotoxin and grade
- `src/farmbench/engine/observe-alerts.ts` — storage aeration alerts and inspection prompts
- `src/farmbench/engine/market-sale-paths.ts` / `src/farmbench/engine/markets.ts` — spot quote at the current day/quality
- Confirm a stored lot's value at sale is derived from the current day's quality and state, not the harvest-day value.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the stored-grain carry decision: drying, storage, quality and sale timing. Do not audit unrelated marketing tools beyond what the carry decision uses. Do not weaken a quality, storage or pricing gate; report the gap instead. Expected rejections (full bin, spoiled lot) are successful outcomes; a silent quality gain or free storage is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/stored-grain-carry-campaign/` under `prompt_results/`. Within it create markdown documents mapping each month/stage of the carry campaign, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, per-month notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed carry exercise showing the observed result.
