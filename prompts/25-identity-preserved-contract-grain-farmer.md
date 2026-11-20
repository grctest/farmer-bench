# Prompt: The identity-preserved / malting-barley contract grower

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a specialty-grain contract grower** producing malting barley or identity-preserved (IP) grain under premium contracts with isolation, cleanout, refuge, tolerance, and stewardship-audit requirements. The purpose is to find out whether this narrower contract-production tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Specialty contracts and identity preservation (premium, downgrade, refuge, cleanout, stewardship audit, licence fines).
- `lat.md/crop-operations.md` — Quality grading, Nutrient settlement, Valuation; `lat.md/crops.md` — Crop quality and rotation memory, Nutrients.
- `lat.md/marketing-channels.md` — Specialty contracts (cleanout, isolation, tolerance), Forward contracts.
- `lat.md/machinery-labor.md` — Inputs and seed-order refuge checks; `lat.md/events-markets.md` — prices and delivery windows.
- `lat.md/tool-catalog.md` — specialty markets, compliance, and inputs tool groups.

From these documents first, understand how the world, rulesets (`standard` and `realism_v1`), the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a contract-grain enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this contract-grain farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent signs a specialty/IP contract, orders refuge-compliant seed, isolates and cleans out equipment, manages nitrogen for protein, harvests to a clean lot, passes cleanout/off-type/refuge/audit gates, and settles the premium. It does not run livestock, processing lines, or a broad elevator business.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — contract offers, `get_profit_levers`, seed SKU/refuge info, `get_crop_guide`.
2. **Contracting** — `sign_marketing_contract`/specialty offer tools, premium terms, tolerance and delivery slot, `get_contractor_rate` if custom work is needed.
3. **Seed** — `order_input` with refuge percentage, `seedOrderRefugeCheck`, input delivery via `pendingInputs`.
4. **Production** — `plant_field`, nitrogen timing for protein (`barleyProteinPctFromNitrogen`, MRTN guidance), `spray_field` label/REI, `manage_sprayer` cleanout/changeover.
5. **Harvest and identity** — `harvest_field`, `maltingBarleyQuality`, `cleanoutHoursRequired`, `offTypeToleranceMet`, `refugeComplianceMet`, `stewardshipAudit` (saved trait seed blocked).
6. **Settlement** — `identityPreservedSettlementCents`/`maltingBarleySettlementCents` on spec, `failedLotPriceCents`/`contaminationDowngrade`/`FAILED_LOT_DISCOUNT_CENTS_PER_BU` off spec, delivery-window penalties.
7. **Profit** — does a fixed-seed 365-day contract year pay the premium above cleanout and compliance costs?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/specialty-contracts.ts` (`contractSettlementCents`, `ipPremiumCents`, `cleanoutComplete`, `offTypeToleranceMet`, `identityPreservedSettlementCents`, `maltingBarleySettlementCents`, `failedLotPriceCents`, `contaminationDowngrade`, `refugeComplianceMet`, `REFUGE_REQUIRED_PCT`, `cleanoutHoursRequired`, `stewardshipAudit`), `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`.
- `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`, `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`, `src/farmbench/engine/nutrient-recommendations.ts`, `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck`.
- `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason`/`cleanSprayer`, `src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer`, `src/farmbench/tools/work-order-label-checks.ts`.
- `src/farmbench/engine/marketing-contracts.ts` (forward terms, collections), `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, `src/farmbench/tools/registry/markets.ts`, `src/farmbench/tools/input-schema-fallbacks.*`.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/runner/dispatcher.ts#availableToolsForState` — contract deadlines and rejection codes are visible and actionable.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit value-added processing, livestock, or greenhouse tech trees except where they share quality or label plumbing.

## 6. Deliverables

Create a new folder named `agent-readiness/identity-preserved-contract-grain-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
