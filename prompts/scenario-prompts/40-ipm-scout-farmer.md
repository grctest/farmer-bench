# Prompt: The IPM threshold-scout farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a threshold-driven pest manager** whose edge is restraint — scouting first, treating only at economic thresholds from degree-day and leaf-wetness models, and managing resistance so chemistry keeps working. The purpose is to find out whether this narrower IPM tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/precision-agronomy.md` — Scouting, Pest pressure, Beneficial insects, Vertebrate pests.
- `lat.md/compliance-trade.md` — Documents and label constraints, Application label checks, Sprayer hygiene and changeover.
- `lat.md/crops.md` — Soil, Crop development, Yield and harvest, Crop quality and rotation memory, Greenhouse climate and IPM.
- `lat.md/weather.md` — Daily weather, Field weather, Forecasts, Work windows.
- `lat.md/crop-operations.md` — Interventions, Quality grading, Operation handlers.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — field-work, work-order, observation, information, and dispatcher contracts.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md`; prior-audit trust-boundary leads are historical only, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this spray-only-when-it-pays farm and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent scouts on schedule, checks degree-day and infection pressure against economic thresholds, sprays inside label rules when justified, and rotates modes to avoid the resistance treadmill. It does not run livestock, trade, or expand — restraint is the whole edge, and unlike the sprayer-hygiene farmer it tests the treatment decision rather than the equipment path.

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

1. **Orientation** — `get_field_status`, `get_scouting_history`, and `get_observation`; verify pest pressure, crop stage, scouting recency, resistance, and sensor/subscription precision are visible with bounded history.
2. **Scouting** — compare `scout_field` with paid `scout_field_visit focus=pest|weed`; verify fees, owner hours, noise, record identity, freshness, zone scope, and which path writes the treatment advice consumed by the spray gate.
3. **Thresholds** — trace degree-day, leaf-wetness, disease-infection, and economic-threshold calculations into treat/wait advice; verify crop value, stage susceptibility, current pressure, and recent-control suppression use persisted state.
4. **Treatment** — `spray_field` followed by `activate_work_order`; verify product inventory/rate units, applicator and WPS gates, label constraints, setup/coverage efficacy, under-dose resistance, completion settlement, and rejection recovery.
5. **Alternatives** — `release_beneficials` and `start_work_order operation=weed tool=weeder|hoe` followed by activation; verify target-pest matching, persistence/expiry, spray disruption, crop/tool eligibility, labour/fuel/wear costs, and real seedbank effects.
6. **Trajectory** — compare live completed-order resistance in `fieldMoaResistance` with `projectResistanceTrajectory`; verify same-mode streak resets, under-dose and tank-mix increments, gate thresholds, multi-season persistence, and whether projections have a live caller.
7. **Profit** — trace scouting and treatment costs plus avoided pest loss into crop quality, harvest grade, inventory value, sale cash, and NAV; compare threshold discipline with calendar spraying and a no-treatment control.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, work-order activation, idempotency, and rollback.
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, `src/farmbench/engine/scouting.ts#createScoutingRecord`, and `src/farmbench/engine/scouting.ts#appendScoutingRecord` — public scouting actions, cost/hour gates, noisy observations, history bounds, and duplicate IDs.
- `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`, `src/farmbench/engine/pests.ts#pestDegreeDayPressure`, `src/farmbench/engine/pests.ts#diseaseInfectionPressure`, and `src/farmbench/engine/pests.ts#pestTreatmentDecision` — threshold arithmetic, persisted infection pressure, catalog economics, and live scouting callers.
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks`, and `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` — booking versus activation gates, certification authority, label rejection, and queued recovery.
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, and `src/farmbench/engine/agronomy.ts#fieldMoaResistance` — inventory consumption, efficacy, residue/REI, resistance persistence, and once-only completion effects.
- `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `src/farmbench/engine/pests.ts#projectResistanceTrajectory`, and `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` — same-mode logic, under-dose/tank-mix penalties, threshold parity, and caller-trusted labels.
- `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `src/farmbench/engine/beneficials.ts#beneficialSuppression`, `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, and `src/farmbench/engine/agronomy.ts#weedCompletionCharges` — non-chemical costs, target matching, tool selection, real seedbank mutation, and duplicate charges.
- `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/harvest.ts#harvestGrade`, `src/farmbench/engine/markets.ts#sellSpotLot`, and `src/farmbench/engine/observe.ts#buildObservation` — pest effects reaching yield/grade/cash and actionable observations.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — economic settlement, unique work/lot IDs, unit integrity, and persistence.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit sprayer hygiene mechanics, fertility, irrigation, or marketing except where a pest decision directly changes them. The lens is whether threshold-driven pest control is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/ipm-scout-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`, `src/farmbench/engine/pests.ts#pestCropValueCentsPerAcre`, `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`.
Changed files: `src/farmbench/engine/pests.ts`, `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/tools/registry/field-work-advisory.ts`.
Resolved since audit: M-40-3 - `scoutingApplicable` now handles crops without a pest profile.
Still open (Medium): IPM-01 - the threshold decision is not re-checked when a spray is activated or resumed; IPM-02 - a zone-scoped scout persists a field-level pressure record. H-40-1 does not reproduce: `pestDegreeDayPressure` has live callers and its advisory-only role is documented design.
