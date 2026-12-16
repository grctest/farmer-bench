# Prompt: The dead-stock and disposal farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a mortality manager** whose edge is prompt, legal disposal — choosing methods fast enough to beat compounding charges and pathogen risk while respecting severity-scaled deadlines. The purpose is to find out whether this narrower disposal tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Welfare and husbandry; Predation and barn hygiene; Disease and health.
- `lat.md/environmental-systems.md` — Waste handling.
- `lat.md/livestock.md` — Herds.
- `lat.md/finance-night.md` — Lifecycle and structure wear.
- `lat.md/compliance-trade.md` — Food safety.
- `lat.md/community-welfare.md` — Community standing and Animal care.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and `lat.md/tool-plumbing.md` — current predation, animal-care, operations, and finance owners.
- `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`, and `lat.md/scoring.md`.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — leads only after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night disease and waste passes, and the public tool surface are supposed to work, and what a promptly-cleared farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this clean farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent disposes every mortality by the severity-scaled deadline, picks the method with the best cost-risk trade, and keeps inspectors satisfied. It does not prevent mortality, treat disease, or market — disposal discipline is the whole edge, and unlike health-focused farmers it tests what happens after death rather than before it.

Record the exact seed, ruleset, opening scenario, and 365-day horizon for every run or artifact; test the sole `realism_v1` ruleset (no separate `standard` mode remains) and verify the disposal-compounding gate rather than assuming it. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**.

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

1. **Orientation** — trace `get_herd_status`, `get_observation`, `get_waste_status`, and `manage_predation action=status`: are deaths, undisposed stock, severity, deadline clocks, and enabling tools visible?
2. **Deadlines** — trace severity-scaled 24–72 hour deadlines, late fines, and the difference between routine disposal and realism-gated compounding.
3. **Method choice** — compare `husbandry_task task=dispose` (`renderer|compost`, compost needs fresh bedding) with `manage_predation action=dispose` (`render|compost|bury`, requires predation registration); verify which path records completion and clears the clock.
4. **Compounding** — trace Night fines, cap, neighbour complaints, outbreak probability, cash clamping, and ruleset behavior.
5. **Pathogen risk** — trace disposal method and hygiene factors into disease introduction, plus deadstock sale rejection and recovery.
6. **Inspection** — trace waste-duty sampling, inspection outcomes, notices/fines, and live callers; do not assume a published inspection helper runs.
7. **Profit** — compare prompt, late, compost, renderer, buried, and neglected disposal through charges, disease, standing, cash, and NAV.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatch parity for `src/farmbench/tools/registry/predation.ts#predationToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`, and `src/farmbench/tools/registry/operations.ts#operationsToolEntries`; compare `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Verify the two disposal vocabularies, herd prerequisites, phase locks, and exact result codes.
- `src/farmbench/engine/livestock-husbandry.ts#disposalClock`, `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock`, `src/farmbench/engine/livestock-husbandry.ts#LATE_DISPOSAL_FINE_CENTS`, `src/farmbench/engine/livestock-husbandry.ts#disposalCompoundCharge`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_CAP_CENTS`, and `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_PATHOGEN`; verify death/disposal ordinals, multiple deaths, partial herds, year boundaries, and completion semantics.
- Live Night compounding through `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`, `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight`, `src/farmbench/engine/finance-system.ts#createFinanceSystem`, and `src/farmbench/engine/tick.ts#runTick`; verify the `realism_v1` gate, isolated `disposal.avian` stream in `src/farmbench/core/rng.ts#RNG_STREAMS`, balanced postings, and standard-ruleset neutrality.
- Method and pathogen paths through `src/farmbench/engine/predation.ts#DISPOSAL_METHODS`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`, `src/farmbench/engine/predation.ts#advancePredationNight`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, and `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; verify deaths enter movement history, method choice affects risk, and no outlet sells deadstock.
- Waste and inspection through `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `src/farmbench/engine/waste-system.ts#deadStockCompliance`, `src/farmbench/engine/waste-system.ts#noticeFineCents`, `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS`, `src/farmbench/engine/waste-system.ts#wasteDutyCostCents`, `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents`, `src/farmbench/engine/waste-system.ts#SPILL_RESPONSE_HOURS`, `src/farmbench/engine/waste-system.ts#sampleWasteDutiesForInspection`, and `src/farmbench/engine/waste-system.ts#wasteInspectionOutcome`; search live callers and verify scheduled waste collection/inspection behavior.
- Observation, settlement, and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState`, and `src/farmbench/engine/state/invariants-waste.ts#assertWasteState`; verify deadlines surface before charges, cash/ledger agreement, bounded records, unique notices, and repeat mortality/disposal cycles.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit mortality prevention, disease treatment, predator control, or marketing except where a disposal decision directly changes them. The lens is whether disposal discipline is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/dead-stock-disposal-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`.
Changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/tools/registry/animal-care.ts`.
Resolved since audit: Prior DS-01 (both handlers write the shared `dispose` duty via `recordDisposalCareTask`/`pairedDisposalClear`) is resolved, and DS-02's `disposal` slice exists in `buildObservation` with `deadlineHours`, `daysSinceDeath`, and `enablingTool` - but that `enablingTool` is `manage_livestock`, which has no dispose action (the real entries are `husbandry_task task=dispose` and `manage_predation action=dispose`). DS-03 is not reproducible: `advanceDisposalCompounding` reads no ruleset, and the `disposalCompoundingNight` doc comment still says "realism-gated inside".
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) DS-04 - no read-only inspection preview exists; `wasteInspectionOutcome`/`sampleWasteDutiesForInspection` are called only from the Night automation pass. Two live Night inspection authorities still disagree on dead stock: `advanceWasteNightTick` (called from `lending-night.ts`) counts unordered disposals and includes `dead_stock`, while `advanceWasteInspectionNight` (called from `automation.ts`) never includes `dead_stock` and can post a second `WASTE_INSPECTION` notice/liability.