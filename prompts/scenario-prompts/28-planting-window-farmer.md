# Prompt: The planting-window farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a planting-timing specialist** whose edge is the calendar — hitting optimum GDD/soil-temperature windows, respecting frost gates, triggering replant decisions, and staying inside insurance planting deadlines. The purpose is to find out whether this narrower timing tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/crops.md` — Crop development, Planting timing and weather losses, Yield and harvest.
- `lat.md/weather.md` — Daily weather, Forecasts, Field weather, Work windows; `lat.md/land-water.md` — Irrigation hazards and frost.
- `lat.md/information-programs.md` — Insurance, Programs; `lat.md/finance-night.md` — Insurance and payroll, Lending and covenants.
- `lat.md/crop-operations.md` — Interventions, Nutrient uptake and settlement; `lat.md/scheduler.md` — Work orders, Scheduling loop, Carry-over and resume.
- `lat.md/tool-catalog.md` — Observation and memory, Field and animals, Money and risk; `lat.md/tool-plumbing.md` — Work-order variants; `lat.md/tool-domains.md` — Work-order tools, Schema fallbacks.
- `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a timing-driven planting operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this timing-obsessed farm and turning a profit. The agent watches soil-temperature gates and forecasts, plants each field inside its optimum window, evaluates crusting/frost/heat damage for replant triggers, and files planting so insurance coverage is never voided. It does not optimize fertility, trade grain, or run livestock — the calendar is the whole edge, and unlike broad crop audits it never touches a rate or a price. Do not invoke a live model provider without explicit operator authorization.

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

1. **Orientation** — `get_field_status` (`*`), `get_field_microclimate` (`*`), `get_weather_forecast` (`*`), `get_crop_guide` (`*`), and `get_replant_advice` (`*`): verify GDD, soil temperature, predicted flowering, local frost/rain, optimum windows, and replant feasibility are observable before the deadline.
2. **Window planning** — compare per-crop planting slopes, calibrated soil-temperature gates, frost-tender overrides, final-planting dates, and remaining GDD. Verify March-based run days are converted correctly to Jan-based insurance dates and that warnings, hard gates, and override consequences are distinct.
3. **Planting execution** — `plant_field` (`*`) with real seed units, machine and operator; trace proposed/queued/active states, `activate_work_order`, seed inventory consumption, establishment factors, intended planting day, and scheduler completion. A booked order must not pay for seed while remaining unexecutable, and a queued order must not consume the same seed twice when activated.
4. **Damage and replant** — use `get_replant_advice` (`*`) and field observations for crusting emergence loss, frost kill, population triggers, and season feasibility; use `plant_field` with `replant:true` or the appropriate zone terminate/replant path. Verify damage is persisted by agronomy/Night, recommendations match the live stand, and failed replant attempts are non-destructive.
5. **Coverage protection** — `enroll_insurance` (`M/A/E`) before the sales-closing deadline, `file_acreage_report` (`M/A/E`) for planted acres, `claim_prevented_planting` (`M/A/E`) only with a real policy, active event, and filed acreage, plus `get_insurance_status` (`*`). Trace final-planting coverage voids, prevented-planting scheduling/Night settlement, indemnity ledger/NAV, and rejection codes with enabling tools.
6. **Heat at flowering** — trace predicted and actual flowering through GDD/vernalization/photoperiod into stage-specific heat loss and final grade/yield. Verify the effect is not a cosmetic advisory and that the same persisted quality reaches every applicable sale outlet.
7. **Profit** — determine whether the recorded 365-day year rewards on-time planting and punishes late planting through yield, replant cost, and coverage rather than through caller labels. Separate technical support from persona economics, repeat an equivalent season path, and verify terminal invariants and scoring rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, and `src/farmbench/tools/registry/finance.ts#financeToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Planting creation and execution: `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`, `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`, `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; follow bound-versus-queued seed consumption, intended-day persistence, and rejection rollback.
- Timing and damage curves: `src/farmbench/engine/timing-curves.ts#calibratedPlantingYieldFactor`, `src/farmbench/engine/timing-curves.ts#calibratedPlantingSoilTempGate`, `src/farmbench/engine/timing-curves.ts#crustingEmergenceLossFraction`, `src/farmbench/engine/timing-curves.ts#replantTriggered`, `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`, `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage`, and `src/farmbench/engine/timing-curves.ts#FINAL_PLANTING_VOID_FACTOR`; search production callers rather than trusting the helper table.
- Development and Night effects: `src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/phenology.ts#gddForDay`, `src/farmbench/engine/phenology.ts#stageForGdd`, `src/farmbench/engine/phenology.ts#vernalizationProgress`, `src/farmbench/engine/phenology.ts#photoperiodFactor`, `src/farmbench/engine/phenology.ts#dailyQualityProduct`, `src/farmbench/engine/agronomy.ts#createAgronomySystem`, and `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`.
- Frost and insurance settlement: `src/farmbench/engine/water-rights.ts#frostPlantingGate`, `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS`, `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`, `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings`, `src/farmbench/engine/programs.ts#filedAcreageFor`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, and `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`; verify date units, caller overrides, one-time indemnity, and ledger/NAV posting.
- Observation and durability: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/scoring.ts#scoreFarmRun`; verify deadlines, replant guidance, and coverage status survive truncation, the next tick, and year rollover.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit fertility programs, pest control, harvest logistics, or marketing except where a planting date directly changes them. The lens is whether timing is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/planting-window-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/phenology.ts#stageForStandGdd`, `src/farmbench/engine/phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS`, `src/farmbench/engine/phenology.ts#solarGddModifier`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`.
Changed files: `src/farmbench/engine/phenology.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry/insurance.ts`.
Resolved since audit: V28-01 (High) is fixed - `createPlantingWorkOrder` rejects `finalPlantingOverride` with `VALIDATION_ERROR` and never stores it in `effectData`; V28-02 is also fixed - `get_replant_advice` reads persisted `stand.plantingDay`/`stand.crustRain48hMm` and echoes caller `plantingDay`/`rainMmLast48h` as ignored.
Still open (Low): F28-A - `get_replant_advice` still lets a caller `crop` override the persisted stand crop for the trigger table.
