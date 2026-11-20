# Prompt: The value-added processing + direct-marketing farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a value-added/direct-market farmer**. This agent grows or buys raw lots, runs wash/pack/cooling/grading and processing lines (cheese, butter, canning, freezing, curing), manages shelf life, and sells finished goods through direct/CSA/food-hub and specialty channels. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crop-operations.md` — Value-added processing, Specialty post-harvest and protected cultivation, Quality grading, Hauling and storage, Harvest logistics.
- `lat.md/marketing-channels.md` — Direct channels, Specialty contracts, Forward contracts and collections, Elevator and freight.
- `lat.md/enterprise-economics.md` — Chains and sale paths; `lat.md/events-markets.md` — prices and market rhythm.
- `lat.md/compliance-trade.md` — Chain audit, Food safety, Label constraints, Specialty contracts and identity preservation.
- `lat.md/finance.md` — Ledger and obligations; `lat.md/tool-catalog.md` — processing/direct/specialty tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a value-added/direct enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this post-harvest business and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys/builds postharvest and processing lines, processes raw lots into graded finished goods within daily capacity, watches shelf life, books direct/CSA/food-hub sales and specialty contracts, handles cleanout/refuge/identity-preservation requirements, and collects receivables. It does not run a broad-acre grain elevator business, livestock herds (except as a raw milk/cheese supplier), or land expansion.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_value_added_status`, `get_postharvest_status`, inventory lots, `get_profit_levers`, `get_upcoming_obligations`.
2. **Raw supply** — grow/buy raw lots; `store_grain`/`manage_storage`, lot identity and traceability, grade.
3. **Capital** — `build_postharvest_line`, `build_processing_line`; NAV-bearing structures and daily capacity.
4. **Processing** — `process_harvest_lot`, `process_value_added_batch`; yield, labour/energy charges, `consumeInventoryQuantity`, graded finished lots.
5. **Shelf life** — `advanceProcessingNight`, expiry haircut, storage conditions; does a 365-day horizon let finished goods sell before decay?
6. **Marketing** — `sign_marketing_contract`, `place_limit_order`, direct/CSA/food-hub sale, `send_to_processing`, specialty premium gates (cleanout, refuge,IP), standing and delivery windows, collections via `settleDueCollections`.
7. **Profit** — is there an agent-visible tool that actually sells a finished-good lot and posts cash? Does a fixed-seed 365-day year pay back line capital and energy?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES`, `buildProcessingLine`, `processValueAddedBatch`, `advanceProcessingNight`) and `src/farmbench/tools/registry/value-added-processing.ts` (`build_processing_line`, `process_value_added_batch`, `get_value_added_status`) — registration, schemas, and whether finished lots can be sold through any public tool.
- `src/farmbench/engine/postharvest.ts` (`POSTHARVEST_LINES`, `buildPostharvestLine`, `processHarvestLot`) and `src/farmbench/tools/registry/crop-animal-expansion.ts` (`build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`) — capacity and grade upgrade actually reach inventory.
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, `engine/ledger.ts`, `engine/market-sale-paths.ts#qualityAdjustedPriceCents`, `engine/marketing-contracts.ts` (`settleDueCollections`, `FORWARD_PREMIUM_BPS`, shortfall/min-price terms), `engine/direct-channels.ts`, `engine/specialty-contracts.ts` (`identityPreservedSettlementCents`, `cleanoutHoursRequired`, `refugeComplianceMet`, `FAILED_LOT_DISCOUNT_CENTS_PER_BU`).
- `src/farmbench/tools/registry/markets.ts` (`sell_spot`, `sell_product`, `sign_marketing_contract`, `send_to_processing`, `place_limit_order`) and `registry/logistics.ts` — check the `sell_product` crop redirect and whether a "finished good" product id is even accepted anywhere.
- `src/farmbench/engine/food-safety.ts`, `chain-audit.ts`, `src/farmbench/tools/registry/records.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants-extra.ts` — traceability/withdrawal gates and logbook requirements reachable from the agent.
- `src/farmbench/tools/input-schema-fallbacks.*` — confirm the processing tools are not stuck with `['action']`-only schemas.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit greenhouse climate, imagery, precision trials, or land auctions except where they supply raw product. Employee management is in scope only as a labor-cost input to processing.

## 6. Deliverables

Create a new folder named `agent-readiness/value-added-direct-marketing-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
