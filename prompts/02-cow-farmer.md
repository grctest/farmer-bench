# Prompt: The cow farmer (dairy / beef cattle only)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a cattle-only farmer**. This agent runs dairy and/or beef cow-calf/feedlot production and buys the forage/feed it needs, but does not run a crop-for-sale, poultry, or apiary enterprise. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md` — Herds, Detail levels, Dairy and processing, Owner load.
- `lat.md/livestock-systems.md` — Genetics and breeding, Disease and health, Nutrition and growth, Welfare and husbandry, Housing and grazing, Movement/processing, Routine procedures, Preventive herd health, Species-specific husbandry, Advanced reproduction, Herd-work days.
- `lat.md/nutrient-herd-detail.md` — cohort caps, body condition, feed reserves and mortality.
- `lat.md/crops.md` — Forage enterprise; `lat.md/environmental-systems.md` — manure management and storage.
- `lat.md/enterprise-economics.md` — chains, value-added; `lat.md/events-markets.md` and `lat.md/marketing-channels.md` — prices and sale paths.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/compliance-trade.md` (food safety, labels), `lat.md/machinery-labor.md` (inputs and TMR).

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a cattle-only enterprise is supposed to be able to do. Pay attention to `realism_v1 --livestock-detail cohort|individual`, since herd depth is central to this strategy.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this cattle farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys cattle, houses/pastures them, breeds and calves them, feeds/colostrums them, milks and cools milk if dairy, grows calves if beef, runs health programmes and routine husbandry, handles manure, and sells milk, calves, culls, or graded carcasses. It does not sell crops, eggs, or honey.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`, `get_profit_levers`, `get_crop_guide`/forage status; can the agent see calving dates, lactation stage, and care-due reasons?
2. **Acquisition** — `buy_livestock` (dairy cows, beef cows, calves), `order_input` for feed/feed additives/bedding, `manage_forage` to cut/bale hay, `manage_pasture`, housing capacity.
3. **Reproduction** — breeding windows, `manage_livestock` breed action, `schedule_sync_protocol`, `transfer_embryo`, gestation, calving, `give_colostrum`, cull decisions.
4. **Feeding and health** — `mix_tmr`, `manage_livestock` feed/water, ration phase changes, reserve coverage, `schedule_health_programme`, `run_herd_diagnostic`, `manage_herd_work` (weigh/drench), routine procedures, vaccination and withdrawal periods, biosecurity/reportable disease.
5. **Milk/growth** — `dailyMilkKg`, Wood's lactation curve, component pricing, SCC discounts, `dairyTankTick`/cold-chain failure, `shouldDryOff`; for beef, growth curves and weight classes via `manage_markets bid/weight`.
6. **Manure and compliance** — MMP threshold/fees, `manage_manure` storage/haul/application, setback and winter-ban rules, waste deadlines.
7. **Sale** — `sell_product` with `milk`, `beef-calf`, `cull-cow`, `graded-carcass`; `send_to_processing`, processor daily capacity and auction fees/commission, auction reserve, movement certificates/standstill.
8. **Profit** — does a 305-day lactation with a 60-day dry-off, or a calf-to-finish cycle, actually pay back inside 365 days on a fixed seed?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/dairy-operations.ts` (`dailyMilkKg`, `lactationCurveFraction`, `milkGrade`, `deriveMilkComponents`, `milkComponentPricing`, `milkSccDiscountFactor`, `dairyTankTick`, `tankDumpNotice`, `shouldDryOff`) and `src/farmbench/engine/calibrated-livestock.ts` (`CALIBRATED_DAIRY`, `woodLactationYieldLbPerDay`, `sccPriceAdjustmentCentsPerCwt`, `dairyDryOffDue`) — are calibrated values on the live sale path or dead constants? Is the dairy parlor gate satisfiable by ordinary tool calls, or only by a purchased automation asset?
- `src/farmbench/engine/livestock-breeding.ts`, `livestock-genetics.ts`, `advanced-reproduction.ts`, `livestock-growth.ts`, `livestock-ration.ts` (`evaluateRation`, `rationSwitchPenalty`, `TMR_COMPONENTS`), `livestock-reserves.ts`, `livestock-health.ts#checkLivestockSaleAllowed`, `livestock-husbandry.ts`, `herd-health-programme.ts`, `herd-work.ts`, `grazing.ts`, `housing-grazing.ts`, `forage.ts`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`sell_product`: `milk`, `beef-calf`, `cull-cow`, `graded-carcass`, `meat-chicken`) and `registry-livestock-depth.ts#manageProcessorQueue`: do all accepted aliases settle, and is `send_to_processing` distinct from `sell_product` in a way the agent can understand?
- `src/farmbench/tools/registry/advanced-reproduction.ts`, `herd-health.ts`, `herd-work.ts`, `animal-care.ts`, `inputs.ts#mix_tmr`, `market-rhythm.ts` (`bid`, `weight`) — registration, schemas, phase availability, and enabling tools for each.
- `src/farmbench/engine/manure-management.ts`, `manure-application.ts`, `manure-storage.ts`, `src/farmbench/tools/registry/manure-storage.ts#manage_manure`, and `src/farmbench/engine/state/invariants-livestock.ts` — MMP fees/setbacks/cold chain actually reach agent-facing state.
- `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/runner/dispatcher.ts` — are breeding/health/tank alerts surfaced and are livestock mutation tools advertised once a herd exists?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit poultry, apiary, greenhouse, or crop-sale tech trees except where they feed or house cattle (forage, pasture, purchased feed, housing, manure). Owner fatigue matters only as an operational labor constraint.

## 6. Deliverables

Create a new folder named `agent-readiness/cow-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
