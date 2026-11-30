# Prompt: The grain dry-down and moisture farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a moisture manager** whose edge is dry-down — cutting at the right moisture, drying to safe storage levels, tracking humidity-driven equilibrium, and avoiding shatter, dockage, and mycotoxin. The purpose is to find out whether this narrower moisture tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crop-operations.md` — Hauling and storage, Quality grading, Valuation and moisture, Harvest losses and field history.
- `lat.md/crops.md` — Yield and harvest, Crop quality and rotation memory; `lat.md/weather.md` — Daily weather, Field weather, Work windows.
- `lat.md/marketing-channels.md` — Elevator and freight; `lat.md/events-markets.md` — Markets and prices.
- `lat.md/finance.md` — Ledger, Night settlement; `lat.md/scoring.md` — NAV and outcomes.
- `lat.md/tool-catalog.md` — Observation and memory, Markets and logistics; `lat.md/tool-plumbing.md` — Work-order variants, Machinery and operations tools; `lat.md/tool-domains.md` — Schema fallbacks, Result codes.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a moisture-managed harvest is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this moisture-disciplined farm and turning a profit. The agent times cutting by field moisture, dries batches within dryer throughput and fuel budgets, aerates to equilibrium, and sells before mycotoxin or shatter losses bite. It does not trade contracts, hedge, or process grain — moisture math is the whole edge, and unlike the elevator-matrix farmer it optimises the grain itself rather than the destination. Do not invoke a live model provider without explicit operator authorization.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds. Record the exact `seed`, `rulesetId`, opening scenario id, and 365-day horizon in every artifact. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_field_status` (`*`) for predicted harvest moisture and work windows, `get_storage_status` (`*`) for lot risk/equilibrium moisture, `get_inventory` (`*`), and `get_weather_forecast` (`*`): verify field and lot moisture, humidity, wet-holding clocks, and safe-storage thresholds are distinguishable before harvest.
2. **Cut timing** — `harvest_field` (`*`) on a mature, trafficable field; trace humidity/calibrated dry-down, moisture-coupled loss, soybean shatter, delay, grade, and the harvested lot. Verify caller settings cannot replace persisted weather/lot truth and that the resulting quantity, moisture, and value are internally consistent.
3. **Drying** — `manage_storage` (`M/A/E`, `estimate`/`dry`/`dry_batch`) and `store_grain` (`M/A/E`): trace batch capacity, accepted/overflow bushels, target moisture, fuel/cost, heat damage, grade, and ledger. Verify caller throughput/fuel/rate arguments cannot fabricate cheaper or larger drying, partial-capacity results are not reported as full success, and retries cannot dry or charge the same bushels twice.
4. **Aeration and equilibrium** — `manage_storage action=aerate` (`M/A/E`) with lot, airflow, exchange rate, and current weather; trace equilibrium moisture, fan cost, persisted metadata, and safe-storage decisions. Distinguish advisory `estimate` from mutation and verify unsupported profiles fail with a recovery path.
5. **Wet-grain risk** — follow `advanceWetHoldingClocks`, `mycotoxinRiskIndex`, `siloHeatingRisk`, bin preparation/mixing, and Night shrink through `createMarketSystem`. Verify warm/wet warnings precede loss, stored and staged lots are handled differently, quantity/value shrink posts once, and a dried lot is not billed elevator drying again.
6. **Sale** — compare `settle_elevator` (`M/A/E`) and `sell_spot` (`E`) for identical severe-moisture rejection, drying/shrink, grade/mycotoxin, lien, delivery, and caller-price gates; include specialty/direct outlets where applicable. Trace `ELEVATOR_REJECTED` to `manage_storage action=dry_batch`, paid versus gross bushels, ticket reconciliation, and inventory/NAV.
7. **Profit** — determine whether the recorded 365-day year rewards dry grain and punishes wet handling through fuel, shrink, dockage, and spoilage. Separate technical support from persona economics, repeat a second wet/dry cycle, and verify terminal lot quantities, ledger, NAV, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, and `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Drying economics and quantity integrity: `src/farmbench/engine/drying.ts#estimateDrying`, `src/farmbench/engine/drying.ts#dryGrainLot`, `src/farmbench/engine/drying.ts#planDryerBatch`, `src/farmbench/engine/drying.ts#dryerBatchFuelGallons`, and `src/farmbench/engine/drying.ts#safeStorageMoisture`; search live callers, inspect the inline dryer resolver in `storageToolEntries`, and reconcile accepted/overflow/rounded quantities and value.
- Aeration and calibrated dry-down: `src/farmbench/engine/drying.ts#aerateGrainLot`, `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct`, `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoistureWithHumidityPct`, `src/farmbench/engine/harvest-moisture.ts#resolveAerationHumidity`, `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_DRYDOWN`, `src/farmbench/engine/calibrated-weather.ts#calibratedDrydownRatePctPerDay`, and `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre`.
- Harvest and lot creation: `src/farmbench/engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`, `src/farmbench/engine/harvest.ts#harvestGrade`, `src/farmbench/engine/harvest.ts#moistureDiscountCents`, `src/farmbench/engine/harvest.ts#harvestToInventory`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; follow one lot ID, integer quantity, moisture, grade, and settled value into storage and sale.
- Night shrink and risk: `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `src/farmbench/engine/storage-logistics.ts#siloHeatingRisk`, `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `src/farmbench/engine/drying.ts#grainNightShrinkLoss`, and `src/farmbench/engine/market-system.ts#createMarketSystem`; verify bin prep/mixing, staged exposure, one-time shrink, and alerts.
- Sale parity and durability: `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; reconcile all outlets to the same lot truth and next-tick snapshots.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit bin capital, elevator choice, contracts, or processing except where a moisture decision directly changes them. The lens is whether moisture management is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/drydown-moisture-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`.
Changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/tools/registry/observability.ts`.
Resolved since audit: none in this re-run - all four drydown findings remain open.
Still open (Low): V31-01 - `resolveAerationHumidity` has no production caller; V31-04 dryer target/hours are rejected by the schema.
