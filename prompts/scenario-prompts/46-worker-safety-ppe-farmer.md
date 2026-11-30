# Prompt: The worker-safety and PPE farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an injury-prevention manager** whose edge is a healthy crew — certifying operators, stocking PPE, managing heat and ergonomic exposure, gating bin entries, and keeping workers-comp costs down. The purpose is to find out whether this narrower safety tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/environmental-systems.md` — Worker safety, Waste handling.
- `lat.md/compliance-trade.md` — Employment compliance and PPE, Compliance filings, Documents and label constraints.
- `lat.md/machinery-labor.md` — Labor, Hiring, morale, and comp, Worker skill, authority, and standing rosters.
- `lat.md/community-welfare.md` — Owner wellbeing, Owner work capacity, Animal care.
- `lat.md/finance-night.md` — Insurance and payroll, Tax and obligations.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — labor, compliance, operations, observation, and dispatcher contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this zero-harm farm and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent certifies operators for dangerous work, stocks PPE, rotates crews out of heat and repetitive strain, gates confined-space bin entries, and files employment paperwork on time. It does not manage agronomy, trade, or expand — crew health is the whole edge, and unlike crew-development farmers it tests protection rather than skill building.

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

1. **Orientation** — `get_safety_status`, `get_labour_compliance_status`, `get_wellbeing_status`, and `get_bin_safety_status`; verify required certifications, worker coverage, incidents, PPE stock, fatigue/injury capability blocks, filing deadlines, and entry hazards.
2. **Certification** — `hire_worker certifications=...`, `train_worker certification=...`, and `manage_workforce action=certify`; verify allowed cert IDs, seeded exams, cost/skill gates, duplicate credentials, and enforcement at spray, haul, equipment, and task activation.
3. **PPE** — `buy_ppe ppeId=... quantity=...`; verify item authority, integer stock, cost, line caps, strongest-stock hazard factor, and measurable effects on worker and owner Night injury rolls.
4. **Heat and ergonomics** — `set_worker_schedule`, task assignment, and `rest_until_fit`; verify live-temperature heat factors, repetitive-hour/fatigue strain, shift bounds, rest/recovery, blocked capabilities, and whether rotation actually reduces exposure.
5. **Bin entry** — compare `bin_entry` with `manage_storage action=enter_bin`; verify lot validation, oxygen/crust/harness/observer gates, denied-entry incident records, dust/fire loss, owner exposure, invariant safety, and parity between both public handlers.
6. **Employment** — `file_labour_compliance`, `pay_payroll`, and `get_labour_compliance_status`; verify filing IDs/deadlines, lateness and follow-up penalties, payroll deadlines, workers-comp premiums/claims, coverage, and once-only postings.
7. **Profit** — reconcile certification/PPE/compliance spend, injuries, lost labour, claims, sick pay, cash, and NAV across protected and unprotected crews; separate injury prevention from persona economics.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, labor availability, idempotency, and rollback.
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`, and `src/farmbench/engine/observe.ts#buildObservation` — safety/PPE/filing truth, incident notices, enabling tools, and observation truncation.
- `src/farmbench/tools/registry/labor-training.ts#laborTrainingToolEntries`, `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`, `src/farmbench/engine/workforce.ts#attemptCertification`, and `src/farmbench/engine/safety.ts#evaluateWorkSafety` — caller certification authority, seeded exam outcomes, cert allowlists, and task-gate parity.
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `src/farmbench/engine/task-assignments.ts#cdlGateForHaul`, and `src/farmbench/engine/labor-system.ts#rollInjury` — operator-state derivation, spray/WPS/CDL gates, injured-worker refusal, and Night injury inputs.
- `src/farmbench/engine/labour-compliance.ts#buyPPE`, `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor`, `src/farmbench/engine/safety-system.ts#safetyIncidentRate`, and `src/farmbench/engine/safety-system.ts#heatInjuryFactor` — stock/cost integrity, hazard factor, live weather, and worker/owner roll callers.
- `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate`, `src/farmbench/engine/wellbeing-system.ts#ownerInjuryProbability`, `src/farmbench/engine/owner-exposure.ts#ownerExposureHazard`, and `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeing` — hours/fatigue units, exposure attribution, owner-only execution, recovery, and consumed exposure state.
- `src/farmbench/tools/registry/operations.ts#operationsToolEntries`, `src/farmbench/tools/registry/storage.ts#storageToolEntries`, `src/farmbench/engine/bin-entry.ts#performBinEntry`, and `src/farmbench/engine/bin-entry.ts#recordBinEntry` — dual entry-path parity, oxygen defaults, lot validation, incident/loss effects, unique IDs, and state invariants.
- `src/farmbench/engine/labour-compliance.ts#fileLabourFiling`, `src/farmbench/engine/labour-compliance.ts#advanceLabourComplianceNight`, `src/farmbench/engine/labour-management.ts#workersCompPremiumCents`, and `src/farmbench/engine/labour-management.ts#workersCompClaimCents` — filing/penalty authority, payroll base, claim coverage, and Night callers.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, and `src/farmbench/engine/bin-entry.ts#assertBinEntryState` — balanced costs, unique filing/entry IDs, capability state, and next-tick durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit skill training, hiring-market depth, agronomy, or marketing except where a safety decision directly changes them. The lens is whether injury prevention is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/worker-safety-ppe-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/labour-compliance.ts`, `src/farmbench/tools/registry/operations.ts`.
Resolved since audit: WSP-8 (`advanceOwnerWellbeing` wrapper with live Night callers), WSP-2 safety-inspection registrations, WSP-4 `rollInjury` folds PPE/certification, WSP-6 `get_safety_status` discloses PPE/heat/strain and an enabling tool, and bin-entry parity via `performBinEntry`.
Still open (Low): WSP-7 - no safety/PPE entry in the opportunity catalog, so no enabling opportunity points at certification or PPE levers.
