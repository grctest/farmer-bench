# Prompt: The weed-program farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a weed-program manager** whose edge is clean fields without treadmill chemistry — managing the seedbank, herbicide carryover, same-mode resistance, and mechanical control within label rules. The purpose is to find out whether this narrower weed tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Soil, Crop development, Yield and harvest, Crop quality and rotation memory, Tillage strategy and field plans.
- `lat.md/compliance-trade.md` — Documents and label constraints, Application label checks, Sprayer hygiene and changeover.
- `lat.md/precision-agronomy.md` — Scouting, Pest pressure, Beneficial insects.
- `lat.md/land-water.md` — Crop history and rotation, Parcels and ownership.
- `lat.md/crop-operations.md` — Interventions, Quality grading, Operation handlers.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — field-work, work-order, observation, and dispatcher contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this clean-field farm and turning a profit. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent tracks the seedbank, rotates herbicide modes, prices mechanical control against chemistry, and uses tillage and rotation to break pressure. It does not chase thresholds for insects or disease, trade, or run livestock — weed economics are the whole edge, and unlike the IPM scout it tests the multi-pass resistance path rather than single-treatment decisions.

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

1. **Orientation** — `get_field_status`, `scout_field`, `scout_field_visit focus=weed`, and `get_scouting_history`; verify seedbank, carryover, spray history, resistance, crop stage, and scouting precision are visible before another pass.
2. **Seedbank and carryover** — trace `createAgronomySystem` into `advanceWeedSeedbank` and `decayHerbicideCarryover`; verify escape/control events, cover-crop effects, organic-matter decay, per-tick versus per-day units, and persistence across the year boundary.
3. **Mode rotation** — `spray_field` plus activation across sequential passes; verify mode-of-action recording, same-mode streaks, rotation resets, under-dose and tank-mix increments, the resistance gate, and completed-order truth.
4. **Mechanical control** — `start_work_order operation=weed tool=weeder|hoe` plus activation; verify attachment selection, weed-stage/crop eligibility, partial efficacy, failed-pass seed spread, labour/fuel/wear charges, and duplicate completion billing.
5. **Tillage and rotation** — `set_tillage_system`, `start_work_order operation=till`, and `plant_field`; verify policy conflicts, residue/erosion/compaction effects, rotation history writes, diversity/penalty calculations, and weed-pressure feedback into quality.
6. **Label gates** — `spray_field`, `activate_work_order`, and harvest/re-entry paths; verify crop/stage windows, annual rate, buffer, wind, rainfast, PHI, REI, supervisor override consequences, and non-destructive recovery.
7. **Profit** — trace chemical, mechanical, tillage, fuel, labour, and yield effects into harvest grade, lot value, sale cash, and NAV; compare rotated chemistry, mechanical control, and a treadmill-chemistry control.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — schema/alias parity, work-order phases, idempotency, and rollback.
- `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, and `src/farmbench/engine/observe.ts#buildObservation` — field/scouting truth, resistance visibility, history bounds, and enabling tools.
- `src/farmbench/engine/agronomy.ts#createAgronomySystem`, `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, and `src/farmbench/engine/soil.ts#decayHerbicideCarryover` — live Night callers, control/escape inputs, decay units, and cross-year state.
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`, `src/farmbench/engine/agronomy.ts#fieldMoaResistance`, and `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` — mode authority, completed-order sequencing, streak reset, resistance increments, and duplicate registration.
- `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`, and `src/farmbench/engine/application-constraints.ts#weedToolDecision` — tool/attachment binding, activation, stage eligibility, failed-pass consequences, and real seedbank mutation.
- `src/farmbench/engine/agronomy.ts#weedCompletionCharges`, `src/farmbench/engine/application-constraints.ts#WEED_TOOL_ECONOMICS`, and `src/farmbench/engine/ledger.ts#postLedgerEntry` — cost authority, quantity/acre units, order-ID deduplication, and cash posting.
- `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `src/farmbench/engine/tillage-policy.ts#tillageSystemForbids`, `src/farmbench/engine/field-history.ts#rotationAcceptance`, `src/farmbench/engine/field-history.ts#plantingRotationQuality`, and `src/farmbench/engine/crop-quality.ts#rotationWeedPressure` — policy/rotation effects reaching field quality and settlement.
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, and `src/farmbench/engine/application-constraints.ts#reiOverrideConsequence` — label authority, caller overrides, worker injury consequences, and phase/horizon boundaries.
- `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `src/farmbench/engine/harvest.ts#harvestGrade`, `src/farmbench/engine/markets.ts#sellSpotLot`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — economic effect, unit integrity, unique IDs, and durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit insect/disease thresholds, fertility math, irrigation, or marketing except where a weed decision directly changes them. The lens is whether resistance-aware weed control is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/weed-program-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry/field-work-resistance.ts`.
Resolved since audit: L-41-3 - seedbank projection (`projectWeedSeedbank`) is wired to a status read; do not re-report it as unwired.
Still open (Medium): M-41-1 - `weedCompletionCharges` suppresses a pass charge when any ledger memo merely contains `(<order.id>)`.
