# Prompt: The swine / pork farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a hog farmer** raising pigs for pork, feed conversion, and optionally curing/processing. The purpose is to find out whether this narrower species tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock.md` — Herds and Detail levels.
- `lat.md/livestock-systems.md` — Nutrition and growth; Disease and health; Welfare and husbandry; Housing and grazing; Movement, processing, and reportables; Routine procedures; Preventive herd health.
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards; Reserves and mortality.
- `lat.md/crop-operations.md` — Value-added processing, including curing and finished-good settlement.
- `lat.md/environmental-systems.md` — Manure management; Manure application; Waste handling; Manure storage and valorization.
- `lat.md/events-markets.md` — Markets and prices; Market report rhythm.
- `lat.md/marketing-channels.md` — Direct channels; Forward contracts and collections.
- `lat.md/enterprise-economics.md` — Chains and sale paths; Upkeep, insurance, and lending.
- `lat.md/finance.md`, `lat.md/finance-night.md`, and `lat.md/scoring.md` — ledger postings, Night settlement, terminal NAV, and outcome gates.
- `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` — current livestock, animal-care, processing, storage, and sales ownership.
- `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/agent-readiness.md` (absent from this checkout), `lat.md/remediation-state.md` (absent from this checkout), and `lat.md/code-quality-improvements.md` (absent from this checkout) — active domains, split seams, invariants, and current remediation leads.

Understand the four-phase/365-day clock, work-order execution, and public tool surface from these documents before testing whether a swine enterprise can acquire, grow, treat, process, sell, and settle through them.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this hog farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent buys pigs or breeders, houses them, feeds phase-appropriate rations, manages health/withdrawal and welfare, grows them on a feed-conversion curve, and sells pork through live-animal or processing/carcass paths, optionally curing some product itself. It does not run cattle, sheep, poultry, bees, or a crop-for-sale enterprise except to grow or buy feed.

Work source-first and treat prior audits only as leads. Record the exact seed, ruleset, opening scenario, and 365-day horizon in the audit header and every evidence matrix. Do not assume seed 1 profitability or generic reference profitability proves this persona.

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

1. **Orientation** — `get_herd_status`, `get_processor_queue`, `manage_markets action=weight`, care-due observations, and processing-slot notices. Verify the actual `manage_markets` actions (`enable`, `calendar`, `bid`, `weight`), not a generic market command.
2. **Acquisition and housing** — `buy_livestock` for `swine`, `order_input` for feed/minerals, `create_housing`/`move_herd` where confinement capacity requires them; verify catalog head limits, arrival movements, and housing activation rather than assuming purchased pigs are immediately saleable.
3. **Feeding and growth** — `manage_livestock action=feed`, `manage_livestock action=water` or `manage_water`, `manage_livestock action=reserves`, and `manage_livestock action=growth_curve`. Trace the four-component swine ration (`cattle-grain`, `soy-meal`, `fodder-roots`, `mineral-mix`), inventory draw, bunk/transition/heat effects, and whether one season reaches a processor-accepted weight. `mix_tmr` is not a swine requirement.
4. **Breeding and health** — `manage_livestock action=breed`, `manage_livestock action=parturition`, `manage_livestock action=colostrum` (with `give_colostrum` retained only as a separately registered alias if the current registry exposes it), `manage_livestock action=treat`, `manage_livestock action=report_disease`, and `manage_livestock action=standstill_status`; verify species windows, gestation/litter progression, colostrum timing, withdrawal, quarantine, and reportable-disease standstills. Routine `manage_livestock action=castrate` and `manage_livestock action=tag_id` must be skill-gated; verify `manage_herd_work` weigh/drench only where its prerequisites and sessions are real.
5. **Welfare, housing, and disposal** — `get_welfare_report`, housing/pasture tools, and `manage_predation` (`register`, `install`, `dispose`, `hygiene`, `risk`, `status`) where applicable. Trace confinement/range effects, heat and stocking pressure, mortality, disposal compounding, and recovery tools without assuming a welfare label creates a premium.
6. **Sale and processing** — compare `manage_livestock action=sell`, `manage_livestock action=auction`, `send_to_processing`, `manage_livestock action=collect product=pork unit=kg`, and `sell_product product=pork`. Check the authoritative livestock sale gate, movement certificates, standstill/quarantine/withdrawal parity, integer head/lot quantities, processor capacity, and receivable collection. For curing, trace `process_livestock` or the valid raw-lot source into `build_processing_line` and `process_value_added_batch`, then `sell_product` for the finished lot; `send_to_processing` is carcass delivery, not value-added curing.
7. **Profit and repeatability** — settle feed, housing, health, processing, and sale costs once; include herd, inventory, structures, receivables, and liabilities in NAV; repeat a grow-out or equivalent cycle and test rejection/rollback paths through day 365. Separate a technically supported loop from a profitable persona result.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — prove exact action/argument/schema/phase parity and non-duplicating registration for every named swine tool.
- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`, and `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` — map every advertised alias to a real action table and identify any description-only action.
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`, `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `src/farmbench/engine/livestock-ration.ts#assessBunkSpace`, `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`, `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg`, and `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` — distinguish live growth/settlement consumers from published-only FCR helpers.
- `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS`, `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`, `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`, and `src/farmbench/engine/herd-work.ts#runWeighSession` — verify species gates, seeded outcomes, operator skill, paid costs, and persisted records.
- `src/farmbench/engine/livestock-welfare.ts#welfareBand`, `src/farmbench/engine/housing.ts#checkHousingCapacity`, `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, and `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill` — prove welfare, crowding, mortality, disposal, and arrival effects reach observations and settlement.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` — verify all live-animal, auction, product, collect, and carcass outlets enforce identical gates without caller-forged price, weight, or quantity.
- `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES`, `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`, `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`, and `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` — trace raw-meat kg conversion, capacity, shelf life, inventory consumption, and finished-good cash exactly once.
- `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/finance-system.ts#createFinanceSystem`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#computeDetailedNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` — check live Night callers, observation fields, ledger/cash synchronization, NAV buckets, safe integers, duplicate IDs, and persistence across the next tick/year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit dairy, sheep, poultry, or apiary tech trees except where they share a generic livestock handler. Grain growing is in scope only as feed supply.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/swine-pork-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`.
Changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-sale-gate.ts`.
Resolved since audit: none newly closed in this re-run; the `droughtActiveForState` live-consumer path was re-verified as a non-closure (it still ignores `feedForGainKg`), so do not cite it as a fix.
Still open (Low): F13-01 - the published `feedForGainKg` helper has no live caller.
