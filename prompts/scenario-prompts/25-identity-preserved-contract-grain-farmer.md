# Prompt: The identity-preserved / malting-barley contract grower

You are auditing FarmBench for agentic readiness under **one narrow production enterprise: a specialty-grain contract grower** producing malting barley or identity-preserved (IP) grain under premium contracts with isolation, cleanout, refuge, tolerance, and stewardship-audit requirements. The purpose is to find out whether this narrower contract-production tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/compliance-trade.md` — Specialty contracts and identity preservation; Documents and label constraints; Application label checks.
- `lat.md/crop-operations.md` — Nutrient uptake and settlement, Quality grading, Valuation and moisture, Harvest losses and field history; `lat.md/crops.md` — Crop quality and rotation memory, Nutrients and fertilizer.
- `lat.md/marketing-channels.md` — Specialty contracts, Forward contracts and collections, Elevator and freight; `lat.md/events-markets.md` — Markets and prices.
- `lat.md/machinery-labor.md` — Inputs and upkeep; `lat.md/scheduler.md` — Work orders, Scheduling loop, Carry-over and resume.
- `lat.md/tool-catalog.md` — Markets and logistics, Info, compliance, and systems; `lat.md/tool-plumbing.md` — Work-order variants, Machinery and operations tools; `lat.md/tool-domains.md` — Schema fallbacks, Argument normalization.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a contract-grain enterprise is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this contract-grain farm and turning a profit. The agent signs a specialty/IP contract, orders refuge-compliant seed, isolates and cleans out equipment, manages nitrogen for protein, harvests to a clean lot, passes cleanout/off-type/refuge/audit gates, and settles the premium. It does not run livestock, processing lines, or a broad elevator business. Do not invoke a live model provider without explicit operator authorization.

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

1. **Orientation** — `get_specialty_terms` (`*`), `get_crop_guide` (`*`), `get_input_market` (`*`), `get_field_status` (`*`), and `get_profit_levers` (`*`): discover programme documents, approved seed SKUs, premium/delivery terms, traps, field state, and enabling tools without treating reference guidance as proof of this farm's economics.
2. **Contracting** — `sign_specialty_contract` (`M/A/E`) creates the programme contract and delivery schedule; `file_specialty_document` (`M/A/E`) files only published document ids. Keep `sign_marketing_contract` (`M/A/E`) for the separate forward family, not as a substitute for specialty identity gates. Verify duplicate signing, delivery-slot/day validation, missing-document recovery, and contract visibility.
3. **Seed** — `order_input` (`M/A/E`) with the catalog seed product, quantity, variety/seed-lot options, and `refugeAcres`/`refugeTotalAcres`; trace `refugeOrderGate`, next-morning delivery, saved-trait licensing, and `relicense_seed` (`M/A/E`) recovery. Verify the exported schema can express the accepted refuge aliases and that caller attestations cannot replace persisted seed identity.
4. **Production** — `plant_field` (`*`) with `contractId`, real `seedLotId`, machine and operator; `fertilise_field` (`M/A/E`) for staged N; `get_malting_n_guidance` (`*`) for protein timing; `spray_field` (`M/A/E`) and `manage_sprayer` (`M/A/E`, `register`/`clean`/`status`) where hygiene applies. Trace queued-versus-bound seed consumption, work-order completion, protein inputs, label gates, and cleanout evidence.
5. **Harvest and identity** — `harvest_field` (`*`) for a mature, trafficable field; `record_isolation` (`M/A/E`) and `sample_lot` (`M/A/E`) to persist measured identity evidence; `file_specialty_document` for required cleanout/off-type/malting rows. Verify saved-trait seed blocks and fines, state-derived cleanout/off-type/refuge/audit gates, lot/field provenance, and that caller pass labels or hours are ignored.
6. **Settlement** — `settle_specialty_contract` (`M/A/E`) against a real `lotId`, bounded quantity, and signed contract; trace IP premium versus failed-lot discount and malting contract-versus-feed fallback through inventory, cash, receivables, and NAV. Compare its gates with `sell_spot` (`E`), `settle_elevator` (`M/A/E`), `sell_direct` (`M/A/E`), and crop-sale redirection so no outlet bypasses identity, quality, lien, delivery, or caller-price rules; include Night delivery misses.
7. **Profit** — determine whether the recorded 365-day contract year pays the premium above seed, nitrogen, isolation, cleanout, compliance, storage, and delivery costs. Separate technical support from persona economics, test a second conforming/failed-lot cycle, and verify terminal invariants and scoring rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and boundary ownership: `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, and `src/farmbench/tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries`; compare their actions and aliases with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Identity and settlement truth: `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `src/farmbench/engine/specialty-contracts.ts#maltingBarleySettlementCents`, `src/farmbench/engine/specialty-contracts.ts#cleanoutEvidenceStatus`, and `src/farmbench/engine/specialty-contracts.ts#stewardshipAudit`. Search live callers of `src/farmbench/engine/specialty-contracts.ts#cleanoutComplete`, `src/farmbench/engine/specialty-contracts.ts#ipPremiumCents`, and `src/farmbench/engine/specialty-contracts.ts#failedLotPriceCents`; do not count helper existence as settlement.
- Seed/refuge and planting provenance: `src/farmbench/engine/input-market.ts#refugeOrderGate`, `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck`, `src/farmbench/engine/input-market.ts#deliverDueInputOrders`, `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/engine/specialty-contracts.ts#programmeIdForContract`, and `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet`.
- Protein, harvest, and identity persistence: `src/farmbench/engine/crop-nutrients.ts#barleyProteinPctFromNitrogen`, `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`, `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, and `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`. Follow the lot and field identity actually written by sampling, isolation, planting, and harvest.
- Sale economics and parity: `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`, `src/farmbench/engine/lender.ts#lienSaleGuard`, and `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`; reconcile ticket data to one cash/inventory posting.
- Observation and durability: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify deadlines, failed gates, and next enabling tools survive truncation, the next tick, and year rollover.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit value-added processing, livestock, or greenhouse tech trees except where they share quality or label plumbing.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/identity-preserved-contract-grain-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`.
Changed files: `src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/markets-specialty.ts`.
Resolved since audit: none - every prior identity-preserved finding still reproduces in current source.
Still open (Medium): F25-01 - `specialtyContractDeadlines` has no caller; `namedDeadlines` scans only `state.market.contracts`, so signed specialty deliveries never appear.
