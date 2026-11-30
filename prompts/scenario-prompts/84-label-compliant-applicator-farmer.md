# Prompt: The label-compliant applicator farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a label lawyer** whose edge is legality — checking every product label for rate, crop, stage, buffer, drift, pollinator, re-entry, and resistance rules before any application leaves the tank. The purpose is to find out whether this narrower label tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/compliance-trade.md` — **Application label checks**, **Documents and label constraints**, **Compliance filings**, and **Sprayer hygiene and changeover**.
- `lat.md/precision-agronomy.md` — **Pest pressure**, **Scouting**, and **Variable rate**.
- `lat.md/crops.md` — **Crop development**, **Yield and harvest**, **Soil**, and **Nutrients and fertilizer**.
- `lat.md/community-welfare.md` — **Community standing** and **Counterparty reputation**.
- `lat.md/environmental-systems.md` — **Worker safety** and **Environmental readiness integration**.
- `lat.md/scheduler.md` — **Work orders**, **Coverage and zones**, **Capacity**, **Scheduling loop**, and **Carry-over and resume**.
- `lat.md/machinery-labor.md` — **Machinery wear** and **Labor**.
- `lat.md/finance.md` — **Ledger** and **Night settlement**; `lat.md/scoring.md` — **NAV and outcomes**.
- `lat.md/tool-catalog.md` — **Field and animals**, **Observation and memory**, and **Info, compliance, and systems**; `lat.md/tool-plumbing.md` — **Work-order variants**.
- `lat.md/remediation-state.md` — **Agent-readiness v4 remediation sweep**; `lat.md/agent-readiness.md` and `lat.md/code-quality-improvements.md` only as current-map leads to re-check in source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work-order scheduler and Night inspection passes, and the public tool surface are supposed to work, and what a label-clean application program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-rejected spray program and turning a profit. Use a documented fixed seed and the public tool surface. The agent checks every label before ordering the pass, respects stage ladders and buffers, honours REI, and rotates modes to stay inside resistance rules. It does not decide pest strategy, clean sprayers, or write tickets — the label gate is the whole edge, and unlike the spray-ticket writer (who documents the job) it tests the gate itself: what passes, what blocks, and why.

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

1. **Orientation** — use `get_crop_protection_label`, `get_field_status`, `get_observation`, `get_drift_risk`, and `scout_field`; verify crop/stage, product inventory, rate units, wind, buffer distance, bloom/pollinators, PHI/REI/plant-back clocks, and resistance are visible before booking.
2. **Label table** — trace `get_crop_protection_label` and the engine label table; verify every catalog crop-protection SKU has coherent rate, crop, stage, buffer, pollinator, re-entry, plant-back, and resistance data, and that descriptive catalog notes cannot override engine rules.
3. **Gate checks** — trace `spray_field` through `createSprayWorkOrder`, `checkApplicationLabel`, `applicationViolationReasons`, and `applySprayLabelChecks`; distinguish the pure checker's first refusal from the public booking policy, and verify every reason is blocked, booked/priced, or explicitly unsupported.
4. **Zone blocks** — test whole-field `standard` and zoned `realism_v1` creation/activation; verify target-zone validation, per-zone annual-rate state, field-stage fallback, buffer geometry, and identical legal-mirror gates at creation and activation.
5. **Rejection taxonomy** — verify current blocking reasons are exactly `PHI`, `REI`, `PLANT_BACK`, and `BUFFER` for public spray booking. Rate, annual-rate, under-rate, wind, drift, inversion, rainfast, temperature, pollinator, stage, crop-window, and RUP cuts must be traced to their actual booked/priced/rejected path; do not assume the pure checker's refusal is the tool's behavior.
6. **Consequences** — trace completed-spray REI closure, `SAFETY_BLOCK`, supervisor-override illness/WPS consequences, drift complaints and standing, efficacy loss, resistance accumulation, inventory/ledger cost, and PHI harvest handling; verify gated and ungated passes differ in persisted state and cash.
7. **Profit and repeatability** — complete legal and rejected spray cycles, recovery/rebooking, and a second mode rotation within 365 days; verify label discipline changes yield, cost, standing, or penalties, and separate technical support from economic viability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Keep scope focused on the label gate and its consequences. Specifically verify:

- `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`, `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`, `src/farmbench/engine/application-constraints.ts#applicationViolationReasons`, `src/farmbench/engine/application-constraints.ts#LABEL_VIOLATION_CODE`, and `src/farmbench/engine/application-constraints.ts#protectionProductLabel`.
- `src/farmbench/engine/application-constraints.ts#CROP_STAGE_LADDER`, `src/farmbench/engine/application-constraints.ts#stageAllowed`, `src/farmbench/engine/application-constraints.ts#DRIFT_MIN_WIND_MPH`, `src/farmbench/engine/application-constraints.ts#bufferMet`, and `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours`.
- `src/farmbench/engine/state/foundation-seams.ts#REI_OVERRIDE_MODES`, `src/farmbench/engine/application-constraints.ts#reiEntryBlocked`, `src/farmbench/engine/application-constraints.ts#reiOverrideConsequence`, and `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome`; establish which helpers have live callers.
- `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks`, `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks`, `src/farmbench/tools/work-order-label-checks.ts#checkStandardSprayBlocks`, `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS`, and `src/farmbench/tools/work-order-label-checks.ts#isBlockingLabelReason`.
- `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder`, `src/farmbench/tools/work-order-planning.ts#sprayLegalContextWithBuffer`, and `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`; verify creation/activation parity, legal-context provenance, operator certification, and REI override behavior.
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`, `src/farmbench/tools/registry/field-work-resistance.ts#withRecordedSprayMode`, and `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries`; verify exact `spray_field`, `scout_field`, and `get_crop_protection_label` schemas and aliases.
- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`, `src/farmbench/engine/crop-interventions.ts#sprayCoverageEfficacy`, `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints`, and `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`.
- `src/farmbench/engine/community.ts#driftComplaintRisk`, `src/farmbench/engine/community.ts#recordNeighbourComplaint`, and `src/farmbench/engine/weather.ts#driftDepositionFactor`; verify the current owner and live callers.
- `src/farmbench/engine/compliance.ts#recordViolation`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Across the loop, explicitly check caller-supplied legal distances, harvest days, hours-since-application, plant-back elapsed days, rates, and override acknowledgements; L/acre versus lb/acre integrity; duplicate order/zone/notice IDs; shadow registrations; rejection rollback; scheduler recovery; and persistence across the next tick and year boundary.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit pest-threshold strategy, sprayer cleaning, ticket writing, or marketing except where a label decision directly changes them. The lens is whether the label gate is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/label-compliant-applicator-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/crop-operations.ts`.
Resolved since audit: L-01 (High) resolved - `strictLabelPolicy` derives strictness from `legal.labelPolicy`/`runConfig.labelPolicy`/`realism_v1` and is ORed with the per-call flag; caveat: no public setter, so standard still defaults to opt-in.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) L-02 - numeric caller values still override state-derived `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays` and `distanceToSensitiveM` at the gate.