# Prompt: The biosecurity and reportable-disease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a disease-containment officer** whose edge is a clean, saleable herd — quarantining arrivals, vaccinating on schedule, certifying movements, freezing sales under standstill, reporting notifiable pathogens, and executing depopulation with indemnity when containment fails. The purpose is to find out whether this narrower biosecurity tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Disease and health; Movement, processing, and reportables; Predation and barn hygiene; Preventive herd health.
- `lat.md/livestock.md` — Herds; Detail levels.
- `lat.md/nutrient-herd-detail.md` — Cohort and animal limits.
- `lat.md/compliance-trade.md` — Food safety; Chain audit and verification.
- `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night disease passes, and the public tool surface are supposed to work, and what a contained herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this outbreak-free farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent quarantines arrivals, vaccinates, certifies every movement, honours standstills, reports notifiable disease, and depopulates with indemnity only when ordered. It does not formulate rations, breed, or chase premiums — containment is the whole edge, and unlike the preventive-health farmer (who schedules routine care) it tests the outbreak path: gates, standstills, and indemnity.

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

1. **Orientation** — use `get_herd_status` (`*`), `get_livestock_movements` (`*`), `manage_livestock action=inspect` (`M/A/E`), and `manage_livestock action=standstill_status`/`standstill` (`M/A/E`). Verify disease, quarantine, arrival-standstill, certificate, treatment, and withdrawal reads are consistent and name the next containment action.
2. **Prevention** — use `husbandry_task task=vaccinate` (`M/A/E`) or `schedule_health_programme`/`run_herd_diagnostic` (`M/A/E`) for vaccination, and `manage_predation` (`M/A/E`) with `register`, `install`, `hygiene`, or `dispose`. Trace vaccine efficacy, barn-hygiene effects, disposal method, and predation introduction multipliers into disease risk; do not treat a paid task as proof of immunity.
3. **Arrival control** — trace `buy_livestock` (`M/A/E`) purchase movements into `arrivalStandstill`, then use `manage_livestock action=movement`/`movement_permit`/`movement_paperwork` (`M/A/E`) to issue a certificate. Test `unreported` movement, destination/contact exposure, evasion fines, certificate identity, and quick-resale blocking without assuming a caller-supplied certificate is valid.
4. **Outbreak** — trace `advanceHerdDisease` and, for detailed herds, `advanceAnimalsSeir` into seeded infection pressure, severity, quarantine, and mortality. Use `manage_livestock action=report_disease`/`reportable_disease`/`disease_order` (`M/A/E`) for `orderStandstill`; distinguish a live outbreak from a caller-created order and verify the reportable-pathogen closed set.
5. **Standstill and sale gates** — compare movement certification with `livestockSaleGate` on `manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction, and processor delivery. Include arrival standstill, quarantine, withdrawal, deadstock, cohort scope, and certificate prerequisites; every outlet must reject before inventory/head/cash mutation.
6. **Depopulation** — use `manage_livestock action=depopulate`/`depopulation`/`depopulation_order` (`M/A/E`) with `head`/`headCount` and `reason`. Verify `depopulationPlan` authorization, remaining-head/value removal, `DEPOPULATION_INDEMNITY_RATE`, cash/government-payment posting, caller `indemnityRate` rejection, notices, and any disposal obligation left behind.
7. **Profit** — reconcile prevention, movement, treatment, blocked-sale, mortality, depopulation, and indemnity effects against cash, receivables, and NAV. Repeat a containment-and-recovery cycle and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, and `src/farmbench/tools/registry/predation.ts#predationToolEntries`; check action aliases, schemas, livestock availability, and phase locks.
- `src/farmbench/engine/livestock-disease.ts#HERD_PATHOGENS`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/livestock-disease.ts#vaccinateHerd`, and `src/farmbench/engine/livestock-disease.ts#herdQuarantined` through `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` and `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail`.
- `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` and `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`; verify cohort/animal scoping, mixed withdrawal, deadstock, and bounded individual tables.
- `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_PATHOGENS`, `src/farmbench/engine/livestock-reportable.ts#REPORTABLE_STANDSTILL_DAYS`, `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`, and `src/farmbench/engine/livestock-reportable.ts#DEPOPULATION_INDEMNITY_RATE`; check caller severity/duration/head/reason validation and once-only settlement.
- `src/farmbench/engine/livestock-movements.ts#appendHerdMovement`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`, `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`, and `src/farmbench/engine/livestock-movements.ts#certificateForHerd`; verify cap eviction, certificate reuse/identity, unreported evasion, and contact-spread notices.
- `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `src/farmbench/engine/livestock-health.ts#recordTreatment`, and `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` across every handler named in stage 5; compare code, state, and rollback behavior outlet by outlet.
- `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`, `src/farmbench/engine/predation.ts#checkBarnHygiene`, `src/farmbench/engine/predation.ts#installPredatorControl`, and `src/farmbench/engine/predation.ts#chooseDisposalMethod` through `src/farmbench/engine/labor-system.ts#createLaborSystem`; verify `advancePredationNight` actually runs for owner-only farms.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, and `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; reconcile `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check duplicate notice/certificate/movement/depopulation IDs, caller-trusted pathogen/severity/standstill/indemnity values, integer head counts, evasion-fine bounds, rejected-sale rollback, all-outlet gate parity, and recovery after quarantine or standstill.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit routine care schedules, ration formulation, breeding, or price strategy except where a containment decision directly changes them. The lens is whether biosecurity and outbreak handling are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/biosecurity-disease-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-health.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
Resolved since audit: BF-01 - `livestockSaleGate` is called before mutation at every livestock sale outlet with `evasionFinePosted` echoed; BF-03 - `appendHerdMovement` retains `purchaseOnFile.certificateId` after ring eviction and `issueMovementCertificate` persists `evasionMarker`; BF-02 - `postEvasionFine` is also called by the movement-permit handler, once-keyed by movement id, so evasion is fined at evasion time.
Still open (Medium): standstill trace-back radius is skipped for a non-poultry herd when premises distance cannot be resolved (only avian flocks fail closed).
Matching audit re-read: `prompt_results/agent-readiness-v6/biosecurity-disease-farmer/findings-and-fixes.md`.
