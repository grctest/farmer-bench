# Prompt: The movement-certificate farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a compliant mover** whose edge is paperwork that moves — logging every herd movement, issuing certificates that unblock sales, and never tripping a standstill. The purpose is to find out whether this narrower movement tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — **Movement, processing, and reportables**, **Disease and health**, and **Welfare and husbandry**.
- `lat.md/nutrient-herd-detail.md` — **Cohort and animal limits** and **Body condition and hazards**.
- `lat.md/livestock.md` — **Herds** and **Detail levels**.
- `lat.md/compliance-trade.md` — **Chain audit and verification**, **Food safety**, and **Records and logbooks**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/finance-night.md` — **Transfers and compliance**.
- `lat.md/scoring.md` — **NAV and outcomes** and **Single-authority valuation adjustments**.
- `lat.md/tool-catalog.md` — **Field and animals** and **Info, compliance, and systems**; `lat.md/tool-plumbing.md` — **Livestock tools** and **Livestock sales and processing**.
- `lat.md/validity-evidence.md#Coverage and methodology` — **Agent-readiness v4 remediation sweep**; `lat.md/lat.md` and `lat.md/provenance-integrity.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a fully documented mover is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-blocked herd and turning a profit. Use a documented fixed seed and the public tool surface. The agent logs arrivals, departures, and pasture moves; issues certificates before sales; and respects caps and standstills. It does not breed, treat, or market — movement paperwork is the whole edge, and unlike the biosecurity farmer (who contains outbreaks) it tests the everyday movement log that keeps ordinary sales legal.

Record the seed, ruleset, opening scenario, and horizon for every artifact or authorized probe. Do not assume seed 1 profitability or generic reference profitability proves this persona. Work source-first and form current findings before consulting prior audits; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**; a source-only audit may establish a defect or impossibility, not runtime success.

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

1. **Orientation** — use `get_observation`, `get_herd_status`, `get_livestock_movements`, `manage_livestock action=standstill_status`, and `get_chain_audit`; verify premises IDs, movement history, certificates, paging cursors, and active standstill clocks are visible before a move or sale.
2. **Logging and certificates** — trace `manage_livestock action=movement` and its `movement_permit`/`movement_paperwork` aliases. Verify `herdId`, integer `head`/`headCount` or animal scope, `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId`, optional `certificateId`, `note`, and `unreported`; this action both issues the permit and appends the movement record. Check the live retention cap and paginated reads.
3. **Arrival discipline** — buy or introduce stock, then attempt an early sale; verify the arrival standstill, purchase-record requirement, certificate timing, and release path are state-derived and identical across sale outlets.
4. **Standstill and quarantine** — trace `manage_livestock action=report_disease`/`reportable_disease`/`disease_order`, `standstill_status`, and the Night disease clock; verify orders block movement and sales, rejection is non-destructive, and recovery is observable. Treat `unreported:true` as a guarded violation path, not a legal bypass.
5. **Verification** — verify movement actions write chain-audit evidence consumed by `get_chain_audit`, annual audits, and conduct scoring; determine whether any public verification action actually samples movement records rather than merely trusting a stored flag.
6. **Sale interplay** — exercise `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell`, and `sell_product`; prove certificate, standstill, quarantine, withdrawal, and deadstock gates have all-outlet parity and name the enabling recovery tool.
7. **Profit and repeatability** — complete multiple documented moves and legal sales within 365 days; verify bounded history does not erase the certificate needed by a later sale, and distinguish technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on movement evidence and sale legality. Specifically verify:

- `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`, `src/farmbench/engine/livestock-movements.ts#movementPage`, `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, and `src/farmbench/engine/livestock-movements.ts#certificateForHerd`.
- `src/farmbench/engine/livestock-cohorts.ts#ANIMAL_PAGE_LIMIT`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, and `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`; confirm which movement cap has live callers and which is legacy.
- `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `src/farmbench/engine/livestock-reportable.ts#standstillStatus`, and `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS`.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` and every caller under `src/farmbench/tools/`; compare validation, forwarded codes, partial-scope handling, and post-rejection state.
- `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`, `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, and `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; verify action aliases, argument fallbacks, phase/domain declarations, and provider-visible schemas.
- `src/farmbench/engine/chain-audit.ts#recordChainAudit`, `src/farmbench/engine/chain-audit.ts#chainAuditReport`, and `src/farmbench/engine/verification.ts#evaluateVerificationCheck`; search for live consumers and prove movement evidence changes an audit or score.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, and `src/farmbench/engine/observe-alerts.ts`; verify movement/certificate/standstill state and next enabling tools survive observation truncation.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`, and `src/farmbench/engine/state/invariants-community.ts#assertCareLedgers`.

Across the loop, explicitly check caller-forged certificate IDs, duplicate movement/certificate/notice IDs, integer head and animal-scope integrity, cap rollover, all-outlet sale-gate parity, rejection rollback, and recovery across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit disease response, breeding, feeding, or price strategy except where a movement decision directly changes them. The lens is whether movement documentation is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/movement-certificate-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: MV-03 is resolved (`IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs` live in `livestock-movements.ts`, and `certificateId` is echoed), and the rollover-earliest-row concern is refuted. MV-01 is only nominally resolved: `MOVEMENT_RECORD_CAP` is still a local 256 literal that mirrors `HERD_MOVEMENT_CAP` (kept local to avoid an engine import cycle), so the two can drift.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Critical) `appendHerdMovement` pins the earliest purchase row and then slices to `-(HERD_MOVEMENT_CAP + 1)`, so a herd can persist 257 movement rows against the 256-row `assertLivestock` invariant; (Medium) MV-02 - no public verification action samples `herd.movements` against `chainAuditReport` evidence.