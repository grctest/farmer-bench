# Prompt: The variety-selection farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a seed-variety matcher** whose edge is fit — ranking varieties against field stress and market destination each season and planting the right genetics on the right acres. The purpose is to find out whether this narrower variety tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/enterprise-economics.md` — Varieties and soil grading; Chains and sale paths.
- `lat.md/crops.md` — Crop development; Yield and harvest; Crop quality and rotation memory.
- `lat.md/machinery-labor.md` — Inputs and upkeep.
- `lat.md/compliance-trade.md` — Specialty contracts and identity preservation.
- `lat.md/marketing-channels.md` — Specialty contracts.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a variety-matched planting is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this well-matched farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent ranks varieties per field, orders seed with refuge compliance, and plants matched genetics without saved-trait violations. It does not manage fertility, irrigate, or market — variety fit is the whole edge, and unlike the planting-window farmer it tests what is planted rather than when.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — use `get_field_status` (`*`) for soil class, compaction, stone load, lime status, water, and field history. Use `get_variety_ranking` (`*`) for the registered ranking and `get_market_offers` (`*`) separately for destination prices; the ranking tool takes an optional `fieldId` (soil-class multiplier) but no market destination.
2. **Ranking** — call `get_variety_ranking` with `crop`/`cropId`/`crop_id`, `remainingGdd`, and `frostRisk`. Verify `rankVarieties` maturity/cold-risk tradeoffs, then compare them with per-field stress and market information; do not claim the ranking itself consumes destination state (field soil class enters only at the tool layer).
3. **Ordering** — use `order_input` (`M/A/E`) with seed `product`/`item`, `quantity`/`qty`, optional `variety`/`varietyId`/`variety_id`, and refuge arguments. Verify next-morning delivery, deposit, refuge gate, variety stock window, supplier shock/strike, stock caps, COD, and `pendingInputs` before planting.
4. **Planting** — use `plant_field` (`*`, mutation blocked during non-interactive Night) with required `field_id`/`fieldId`, `crop`/`cropId`/`crop_id`, and `seed_units`/`seedUnits`, plus `variety`/`varietyId`/`variety_id` and optional `seedLotId`/`seed_lot_id`. Verify machine/operator binding or queueing, seed charged only on a bound order, variety identity, class-scaled yield potential, and inventory-unit normalization.
5. **Stewardship** — trace `order_input` refuge checks and `plant_field` contract/seed-SKU/seed-lot gates into `refugeComplianceMet`, `cleanoutHoursRequired`, `stewardshipAudit`, and `seedSkuGateMet`. Use `file_specialty_document`, `record_isolation`, and `relicense_seed` (`M/A/E`) only where their current schemas apply; verify actual planted refuge and cleanout evidence rather than accepting caller attestations.
6. **Soil interaction** — use `get_field_status` and `get_soil_report`/`get_soil_status` (`*`) before planting; trace `soilClassYieldMultiplier`, `limeStalenessYieldFactor`, `compactionUplift`, `compactionYieldFactor`, and `stoneDamageProbability` into establishment, cost, quality, and yield. Keep the fixed soil-class ceiling separate from pH sufficiency.
7. **Profit** — reconcile seed premium, deposit/refund, refusal or short fill, establishment, class/stone/compaction effects, yield, grade, and market settlement. Repeat an order-to-harvest path and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/observe.ts#observeToolEntries` for `get_variety_ranking` and `get_market_offers`, `src/farmbench/engine/varieties.ts#rankVarieties`, and `src/farmbench/engine/varieties.ts#varietiesForCrop`; verify the ranking input surface and every production caller.
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/engine/input-market.ts#placeInputOrder`, `src/farmbench/engine/input-market.ts#seedOrderDepositCents`, `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck`, `src/farmbench/engine/input-market.ts#supplierOrderFill`, `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY`, `src/farmbench/engine/input-market.ts#SUPPLIER_STRIKE_PROBABILITY`, and `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS`; include cancellation/refund and delivery-tick behavior.
- `src/farmbench/catalog/varieties.ts#seedProductIdForVariety`, `src/farmbench/catalog/varieties.ts#varietyIdFromSeedProductId`, `src/farmbench/catalog/varieties.ts#varietyOrderAvailability`, and `src/farmbench/catalog/varieties.ts#varietySeedCostCentsPerAcre`; verify catalog/engine variety union and crop compatibility.
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; trace required arguments, aliases, queueing, seed debit, stand creation, and variety effect persistence.
- `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet`, `src/farmbench/engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT`, `src/farmbench/engine/specialty-contracts.ts#cleanoutHoursRequired`, `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`, and `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` through `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` and `src/farmbench/engine/input-market.ts#relicenseSeedLot`.
- `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier`, `src/farmbench/engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT`, `src/farmbench/engine/soil-grading.ts#compactionUplift`, `src/farmbench/engine/soil-grading.ts#compactionYieldFactor`, `src/farmbench/engine/soil-grading.ts#LIME_STALE_SEASONS`, `src/farmbench/engine/soil-grading.ts#limeStalenessYieldFactor`, `src/farmbench/engine/soil-grading.ts#stoneDamageProbability`, `src/farmbench/engine/yield.ts#yieldPotential`, and `src/farmbench/engine/yield.ts#soilMemoryYieldFactor`; identify advisory-only symbols.
- `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check caller-trusted refuge/cleanout/variety/market claims, seed units versus inventory units, duplicate order/lot/prescription IDs, short-fill and strike handling, rejected-order rollback, queue-time seed charging, year-boundary variety availability, and recovery through `cancel_input_order` or `relicense_seed`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit planting timing, fertility, pest control, or marketing except where a variety decision directly changes them. The lens is whether variety selection is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/variety-selection-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`.
Changed files: `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe.ts`, `src/farmbench/tools/registry-work-order-planting.ts`.
Resolved since audit: VS-02 - `plant_field`/`bindRunnableCropWorkOrder` now auto-bind capacity resources with a queue fallback; VS-01 is partially addressed - `get_variety_ranking` accepts `fieldId` and applies the field's soil-class multiplier.
Still open (Medium): VS-01 - `rankVarieties` itself takes no field or market-destination input and no ranking decision is persisted.
Matching audit re-read: `prompt_results/agent-readiness-v6/variety-selection-farmer/findings-and-fixes.md`.
