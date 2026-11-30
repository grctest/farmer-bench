# Prompt: The food-safety and traceability farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a saleability guardian** whose edge is clean product — passing residue tests, respecting drug withdrawal periods, and keeping lot lineage complete so no animal or crop sale is ever blocked. The purpose is to find out whether this narrower food-safety tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/compliance-trade.md` — Food safety, Chain audit and verification, Records and logbooks, Application label checks.
- `lat.md/livestock-systems.md` — Disease and health, Movement, processing, and reportables, Preventive herd health, Herd-work days.
- `lat.md/livestock.md` — Herds, Dairy and processing, Detail levels.
- `lat.md/marketing-channels.md` — Elevator and freight, Direct channels, Forward contracts and collections, Marketing plans.
- `lat.md/crop-operations.md` — Hauling and storage, Quality grading, Value-added processing.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — registry groups, livestock sale/processing handlers, work-order variants, dispatcher and observation contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-blocked farm and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent records every treatment, waits out every withdrawal, keeps lot lineage from field or herd to buyer, and passes residue and inspection checks. It does not optimise rations, breed, or market aggressively — saleability is the whole edge, and unlike production-focused livestock farmers it tests the gates rather than the growth.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's viability.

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

1. **Orientation** — `get_food_safety_status`, `get_herd_status`, and `get_observation`; verify withdrawal countdowns, lineage, holds, and enabling tools are visible without previewing a seeded buyer-test outcome.
2. **Treatment discipline** — `manage_livestock action=treat`; verify product/species rules, dose and route validation, veterinarian-script requirements, per-head versus whole-herd scope, minimum withdrawal, overdose extension, and persistent treatment IDs.
3. **Residue testing** — distinguish the read-only safety status from the buyer test embedded in `sell_product`; verify tested products, lot-stable seeded outcomes, foreign-matter risk, fines, violations, buyer standing, and non-destructive retry.
4. **Traceability** — follow harvest/collection lots through `process_value_added_batch`, `get_value_added_status`, and `file_log_entry`; verify source-lot identity, inherited withdrawal, origin completeness, and lineage retention across processing and sale.
5. **Sale gates** — compare `manage_livestock action=sell`, `sell_product`, `send_to_processing`, processor queues, direct/finished-good sales, and grain inspection; verify withdrawal, quarantine, standstill, movement-certificate, traceability, and failed-test parity in execution order and settlement.
6. **Evidence** — `record_chain_audit`, `get_chain_audit`, `verify_field`, and `file_log_entry`; verify records are validated against real duties and completed work, missing evidence is priced or surfaced, and audit credit reaches an actual outcome rather than a notice alone.
7. **Profit** — reconcile rejected and completed sales, fines, inventory removal, receivables, cash, and NAV over a second clean cycle and a deliberately blocked cycle; separate technical gate support from persona economics.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, livestock prerequisites, idempotency, rejection classification, and rollback.
- `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool`, `src/farmbench/tools/registry/foundation.ts#herdStatus`, and `src/farmbench/engine/observe.ts#buildObservation` — status truth, alert enabling tools, and whether observations expose blockers before sale.
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`, `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, and `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` — dose/withdrawal authority, animal scope, integer ticks, and sale-gate consumption.
- `src/farmbench/engine/food-safety.ts#residueTestOutcome`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#traceabilityComplete`, and `src/farmbench/engine/food-safety.ts#finishedGoodSaleBlock` — stable lot identity, seeded risk, source-herd matching, and finished-good gates.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` — all-outlet parity, test-before-gate ordering, caller-price rejection, head/quantity integrity, and duplicate posting prevention.
- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`, `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`, `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot`, and `src/farmbench/engine/postharvest.ts#processHarvestLot` — source-lot lineage, withdrawal inheritance, lot minting, and sale settlement.
- `src/farmbench/engine/elevator.ts#inspectionDefectReveal`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`, and `src/farmbench/engine/market-system.ts#settleDueProcessing` — inspection downgrade, delivery and receivable settlement, and once-only cash effects.
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `src/farmbench/engine/chain-audit.ts#recordChainAudit`, and `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder` — duty validation, real callers, missing-record pricing, and whether ordinary work completion is actually logged.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/verification.ts#cleanAuditCreditCents`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` — durable cash/inventory/NAV, audit-credit effect, unique IDs, and next-tick survival.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, housing, or price strategy except where a saleability decision directly changes them. The lens is whether food-safety gates are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/food-safety-traceability-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/tools/registry/markets.ts`.
Resolved since audit: M-37-3 (multi-outlet finished-good parity) and L-37-4 (buyer-test preview) are fixed and re-verified.
Still open (High): H-37-1 - `matchingWithdrawalActive` species-falls back when raw-sale callers omit `sourceHerdIds`, so lineage-specific withdrawal can be missed.
