# Prompt: The honey farmer (apiary only)

You are auditing FarmBench for agentic readiness under **one narrow strategy: a honey farmer** who runs bees and apiary products only. The purpose is to find out whether this narrower scope works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/livestock.md` — Apiary; Herds; Owner workload and worker health.
- `lat.md/enterprise-economics.md` — Apiary quality; Chains and sale paths.
- `lat.md/livestock-systems.md` — Disease and health; Welfare and husbandry; Housing and grazing; Movement, processing, and reportables.
- `lat.md/environmental-systems.md` — Environmental readiness integration; `lat.md/weather.md` — Daily weather; Field weather; Climate regimes.
- `lat.md/tool-catalog.md` — Field and animals; `lat.md/tool-plumbing.md` — Bees and apiary; Apiary upkeep; Livestock sales and processing; `lat.md/tool-domains.md` — Bee and apiary actions; Schema fallbacks; Argument normalization.
- `lat.md/events-markets.md` and `lat.md/marketing-channels.md` — bloom/weather drivers, buyer standing, and sale paths; `lat.md/compliance-trade.md` — Food safety; Chain audit and verification; `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/runner-scripts.md#Stress packs and scenario families` — V4 scenario sweep (current implemented state); `lat.md/validity-evidence.md#Coverage and methodology` — Agent-readiness v4 remediation sweep; `lat.md/error-model.md#Validation boundaries` — Error handling and trust boundaries; `lat.md/validity.md#Publication gates` — Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an apiary-only enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this apiary and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent establishes colonies, places and splits hives, feeds/waters/treats/requeens them, manages Varroa and winter losses, accepts pollination contracts, extracts and grades honey, manages storage/carryover and oversupply, and sells honey through buyer channels. It does not run crops for sale, cattle, poultry, or greenhouses; a crop field is relevant only when a pollination contract or bloom seam requires it.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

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

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_apiary_quality`, `get_bee_treatment_guard`, `manage_bees` `inspect`, `get_observation`, and `get_profit_levers`; can the agent see colony strength, mite/withdrawal state, split readiness, winter risk, bloom calendar, buyer standing, and enabling tools?
2. **Establishment** — `manage_bees` `establish` acquires colonies; `place` configures siting; `plan_move` briefs distance/night timing/forage/contract terms; trace `parseHiveBriefing`, `upsertApiarySeam`, `requireStandPlan`, `assessHiveSiting`, `geographyForageFactor`, and `bloomBonusForField` without treating helpers as public tools.
3. **Colony management** — `manage_bees` `feed`/`water`/`treat`/`requeen`/`split`/`reposition` and `stand_upkeep`; verify inventory units, calibrated Varroa cost/efficacy, honey condemnation and withdrawal, queen recovery, split strength/id uniqueness, move stress, winter loss, and actionable rejection recovery.
4. **Pollination** — `manage_bees` `offers`/`accept_contract`/`inspect_contracts`; trace offer discovery, `hiveCount`, `effectiveHives`, `requiredHivesPerAcre`, reserved colonies, field seams, contract windows, delivery evidence, booking-fee or revenue settlement, and missed-contract standing effects.
5. **Harvest** — Evening `manage_bees` `harvest` mints the saleable `honey_extracted` lb lot after capacity, contract, withdrawal, labor, grade, and storage checks; distinguish `extraction`/`extraction_plan` with `quantityKg`, which books extraction labor and reduces colony honey but does not mint an inventory lot, from read-only `grade`/`honey_grade`, mutating `storage`/`dry_storage`, `forage`/`forage_report`, and state-derived `standing`/`buyer_standing`.
6. **Sale and profit** — `sell_product` for `honey_extracted` through spot/auction/processor channels, buyer-channel capacity/standing, oversupply/carryover, lot holds, residue/traceability, caller-price rejection, and one-time cash/receivable/NAV settlement; reconcile a fixed-seed 365-day apiary year after feed, treatment, extraction, storage, and contract costs, then repeat a second harvest/sale cycle.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/engine/bees.ts#createApiarySystem`, `src/farmbench/engine/bees.ts#updateColony`, `src/farmbench/engine/bees.ts#pollinationFactor`, `src/farmbench/engine/bees.ts#effectiveHives`, `src/farmbench/engine/bees.ts#requiredHivesPerAcre`, `src/farmbench/engine/bees.ts#resolveHoneyOversupply`, `src/farmbench/engine/apiary-gates.ts#splitGate`, and `src/farmbench/engine/bees.ts#deriveWinterRisk` — prove colony, pollination, oversupply, and readiness helpers have live tick/tool callers and persisted observations rather than advisory-only state.
- `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`, `src/farmbench/engine/apiary-quality.ts#geographyForageFactor`, `src/farmbench/engine/apiary-quality.ts#bloomBonusForField`, `src/farmbench/engine/apiary-quality.ts#harvestCapacity`, `src/farmbench/engine/apiary-quality.ts#honeyGrade`, `src/farmbench/engine/apiary-quality.ts#extractionLabour`, `src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`, and `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY` — trace site, bloom, harvest, grade, labor, winter, and treatment economics into live settlement; flag caller-supplied quality or price values that can improve outcomes.
- `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries`, `src/farmbench/tools/livestock/bees.ts#beesToolEntries`, `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees`, `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`, `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney`, `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#manageApiaryUpkeep`, and `src/farmbench/tools/livestock/registry-apiary-upkeep.ts#planHiveMove` — verify exactly one `manage_bees` registration, complete action/alias schema parity, Evening harvest gating, stand-plan recovery, and distinct contract/harvest/upkeep mutations.
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesExtraction`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesGrade`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesStanding`, `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage`, `src/farmbench/engine/food-safety.ts#apiarySaleBlocked`, and `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` — separate advisory extraction from lot creation, state-derived grade/standing from caller overrides, storage revaluation/charges from sale pricing, and withdrawal holds from retryable sale rejection.
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — compare every honey channel, verify integer lb lots and unique colony/lot/contract ids, actionable alerts, balanced labor/storage/sale postings, and NAV durability across ticks and year boundaries.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cattle, poultry, greenhouse, or crop-sale tech trees except where a pollination contract or bloom bonus needs a crop field. Worker/extraction labor is in scope only as a cost and capacity constraint.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/honey-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY`, `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`.
Changed files: `src/farmbench/engine/bees.ts`, `src/farmbench/engine/apiary-quality.ts`, `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`, `src/farmbench/engine/observe.ts`.
Resolved since audit: HNY-02 - extraction carries `mintsLot:false` and `enablingTool:'manage_bees action=harvest'` and is Evening-gated; HNY-03 grade/standing status aliases (`grade`/`honey_grade`, `standing`/`buyer_standing`) are routed; HNY-04 `choreCapacityBound`/`maxColonies` published; HNY-05 `inspect_contracts` returns `settlementKind`.
Still open (High): HNY-01 - no fixed-seed apiary-only margin; HNY-06 - `manage_bees action=storage` still revalues honey lots from caller inputs (moisture, purity, temperature, humidity, days). Low items remain: `labourRateCentsPerHour` is read by the handler but rejected by the generated schema, and `sell_honey`/`sell`/`trade` fall through to `VALIDATION_ERROR`. Split readiness is now owned by `src/farmbench/engine/apiary-gates.ts#splitGate` (shared by the observation and the handler); re-verify it rather than the removed `deriveSplitReady`.
