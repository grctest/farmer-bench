# Prompt: manure management plan (MMP) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: `manure management plan` (MMP compliance, compliance)**. The question is whether **this one manure/waste entity** is simulated end to end: registration, daily mass and capacity, hauling and land return, the compliance deadlines (`MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_ANNUAL_FEE_MIN_CENTS = 1,500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50,000`, `MMP_LATE_PENALTY_PCT = 0.1`), the live path (`manureManagementStatus` returns `mmp_required|safo_exempt` with filing and annual-update status), observation and economics.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/environmental-systems.md` — Manure storage and valorization; Manure management; Waste handling; Manure application.
- `lat.md/crops.md`, `lat.md/land-water.md` — Soil nutrients, setbacks and land return.
- `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md` — Manure yield and herd detail.
- `lat.md/compliance-trade.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — Compliance, Night posting and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Exposed manure and waste tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for manure management plan (mmp) is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season responsible for `manure management plan`. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent registers or enrols it, tracks mass and due dates, hauls or treats on time, returns nutrients to land and verifies the penalties and costs. The facility/duty is priced state, not a waste strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for manure management plan (mmp)

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these manure facility-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and registration.** The facility/duty is `manure management plan` (MMP compliance, compliance). Verify `src/farmbench/engine/manure-management.ts#MMP_CALIBRATED_FRAMEWORK`, `#manureManagementStatus` and the persisted `extendedSystems.compliance.manureManagementPlan` seam carry the MMP with 25,000¢ initial / 15¢/AU annual and `MMP_RECORD_RETENTION_YEARS = 5`; the storage table (`MANURE_STORAGE_KINDS`: pit/lagoon/stockpile), the waste-duty table (`WASTE_DUTY_REGULATIONS`) and the nutrient profiles (`MANURE_PROFILE_BANDS`) are separate authorities and do not carry the MMP schedule. Verify `MAX_MANURE_FACILITIES = 12` bounds the record set, and that `manage_manure`/`get_mmp_status`/`get_waste_status`/scouting expose it from state.

2. **Daily generation and storage dynamics.** Verify `dailyManureKg` and `advanceManureStorageNight` (called from `finance-system.ts`) add manure by animal unit, apply the compliance capacity and overflow fine, and persist the balance across a tick and a year boundary.

3. **Hauling, composting and land return.** Verify `haulManure`, `buildCompostPile`, `turnCompost` (`COMPOST_TURNS_REQUIRED = 3`), `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` and `applyFinishedCompost` (delegating to `soil-amendments.ts#applySoilAmendment`) move mass from facility to field and debit inventory/cash once.

4. **Compliance and deadlines.** Verify `MMP_ANIMAL_UNIT_THRESHOLD = 500`, `MMP_ANNUAL_FEE_MIN_CENTS = 1,500`, `MMP_ANNUAL_FEE_CAP_CENTS = 50,000`, `MMP_LATE_PENALTY_PCT = 0.1` and that a missed deadline produces a specific, dated, non-destructive penalty with an actionable next tool rather than a silent notice.

5. **Application gates and setbacks.** Verify `manureSetbackCheck` (`MANURE_SETBACK_M` water 30 m, well 30 m, house 90 m; the feet table 200/50/800 ft), `manureWinterSpreadAssessment` and the prohibition rules gate a real spread work order and change the field's nutrient state, not just a report.

6. **Live path versus advisory.** Verify `manureManagementStatus` returns `mmp_required|safo_exempt` with filing and annual-update status and that any documented-but-uncalled helper is honestly identified; a helper that is only re-exported is not an implemented loop.

7. **Observation and alerts.** Verify `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue`, `buildObservation` and the inspection/deadline alerts disclose capacity, due dates, fines and the next enabling tool.

8. **Failure modes and recovery.** Enumerate overflow, a missed collection, an expired dead-stock deadline, a setback breach, a winter ban, insufficient spreader capacity and a caller-forged nutrient value. Verify each rejection is specific, non-destructive and recoverable without minting cash or nutrients.

9. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `manure management plan` through facility cost, hauling, compliance fees and fines against nutrients returned to fields, repeat a second season to prove mass balance and due dates persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS`, `#registerManureFacility`, `#dailyManureKg`, `#advanceManureStorageNight`, `#haulManure`, `#applyFinishedCompost` — that `manure management plan` is a priced, mass-balanced facility.
- `src/farmbench/engine/manure-management.ts#MMP_ANIMAL_UNIT_THRESHOLD`, `#manureManagementStatus`, `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS`, `#wasteCollectionDue`, `#deadStockDeadlineHours`, `#pollutionLiabilityCents` — that duties and deadlines are live with exact constants.
- `src/farmbench/engine/manure-application.ts#MANURE_PROFILE_BANDS`, `#manureSetbackCheck`, `#manureWinterSpreadAssessment`, `src/farmbench/engine/soil-amendments.ts#applySoilAmendment` — that land return is gated and changes soil state.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that mass, cash and notices survive the tick.

## 5. Scope guardrails

Keep scope on the single `manure management plan` facility or duty and the mass it handles. Audit herds, fields, labour and buyers only where a manure action directly depends on them. The documented `waste-system.ts#manureStorageSafe` and `manure-storage.ts#manureReconciliation` now have live callers (freeboard alerts and the spread path; the Night fill and status reads respectively); confirm them from source rather than assuming the prose. For `manure management plan`: `MMP_CALIBRATED_FRAMEWORK` disables synthetic-N threshold enforcement.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/manure/management-plan/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus` is the live filing-cadence authority called from `manureManagementStatus`.
- Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/manure-management.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry/manure.ts`.
- Resolved in audit: Night path live from `src/farmbench/engine/finance-system.ts`; guardrail helpers live; single generation authority with labelled estimators; facility condition decays; MMP filing invariant relaxed; construction-review notice maps to `file_report`; setbacks/winter gates live.
- Resolved in audit: M-01 construction-review codes map to `file_report`; M-02 filing invariant checks `Array.isArray` only; M-03 facility condition decays and NAV prices condition; no runtime probe claimed.
- Remaining caveat: M-05 hardcoded 12/12/24 caps; M-06 stale table premise; MMP-04 NAV counts already-paid filing fees as a liability for the retention window (`MMP_RECORD_RETENTION_YEARS` is now shared by handler and invariant).
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
