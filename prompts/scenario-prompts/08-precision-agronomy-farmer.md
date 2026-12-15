# Prompt: The precision-agronomy / data-driven crop farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a data-driven crop farmer** whose edge is information — scouting, soil tests, variable-rate prescriptions, imagery, strip trials, sensors/subscriptions, and targeted pest control — rather than livestock or scale. The purpose is to find out whether this narrower tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/precision-agronomy.md` — Scouting; Soil testing; Variable rate; Strip trials; Pest pressure; Beneficial insects; Vertebrate pests; Seeded pressure.
- `lat.md/information-programs.md` — Advice and rumours; Sensors and subscriptions; Information dating; Professional consultations.
- `lat.md/crops.md` — Soil; Crop development; Soil amendments and biologicals; Precision imagery and decision support; `lat.md/weather.md` — Forecasts; Field weather; Work windows.
- `lat.md/spatial-realism.md` — Field zones; `lat.md/spatial-internals.md` — Cell kernels; Coverage masks; `lat.md/land-water.md` — Farm utilities; Water operations.
- `lat.md/compliance-trade.md` — Application label checks; `lat.md/tool-catalog.md` — Info, compliance, and systems; Crop and animal expansion; `lat.md/tool-plumbing.md` — System tool groups; `lat.md/tool-domains.md` — Schema fallbacks; Argument normalization.
- `lat.md/finance.md` — Ledger; Night settlement; `lat.md/agent-readiness.md` (absent from this checkout) — V4 scenario sweep (current implemented state); `lat.md/remediation-state.md` (absent from this checkout) — Agent-readiness v4 remediation sweep; `lat.md/code-quality-improvements.md` (absent from this checkout) — Error handling and trust boundaries; Gates and verification. Use earlier audits only as leads after current-source analysis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a precision-agronomy operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this data-driven farm and turning a profit. Choose and record a fixed seed, ruleset, opening scenario, and horizon; do not assume seed 1 profitability or generic reference profitability proves this persona. The agent buys sensors, starts subscriptions, scouts and soil-tests, builds management zones and prescriptions, orders imagery and applies prescriptions through variable-rate irrigation, runs strip trials, releases beneficials and installs wildlife control, consults specialists, and verifies that information spending changes yield and profit. It does not run livestock, bees, processing, or land expansion.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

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

Across the loop, include discovery, enabling tools, scheduler/Night effects, observation, sale gates, ledger/NAV, invariants, and repeatability where relevant.

1. **Orientation** — `get_field_status`, `get_zone_detail`, `get_climate`, `get_advice`, `get_value_of_information`, and `get_observation`; can the agent see field/zone truth, information freshness, sensor coverage, trial confidence, and the next enabling tool without hidden-state leakage?
2. **Invest in information** — `buy_sensor`, `get_sensors`/`list_sensors`, `subscribe`, `get_subscriptions`, and `manage_consultation` `request`/`status`; verify catalog ids, field assignment, cash/owner hours, expiry, latency, noise reduction, duplicate aliases, and dated freshness.
3. **Ground truth** — `scout_field`, `scout_field_visit`, and `soil_test`; trace sampling conditions, turnaround, nitrate credit, composite/grid modes, management-zone creation, `buildManagementZones`, `variableRatePrescription`, and `variable_rate_apply` without presenting engine helpers as public tools.
4. **Imagery and prescriptions** — `order_imagery`, `get_imagery_status`, `apply_imagery_prescription`, `set_variable_irrigation`, `schedule_irrigation`, and `schedule_fertigation`; verify a fresh reading changes real per-zone rates, management zones work under the selected ruleset, `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode:precision_grid`, and irrigation/fertilizer work orders still require activation.
5. **Targeted intervention** — `release_beneficials`, `scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`, pest thresholds/resistance, label checks, and normal crop work orders; prove paid controls change live damage/yield and that rejected treatments preserve a retry path.
6. **Experiments** — `run_strip_trial`, `get_trial_results`/`get_strip_trials`; verify two registered varieties, 2–6 replicates, 1–3 year duration, cash/owner hours, yearly noisy results, confidence intervals, and whether any estimate is actually usable for a later decision inside the 365-day horizon.
7. **Sale and profit** — harvest and sell the resulting crop through `sell_spot`/`sell_direct`/`sign_marketing_contract`; reconcile sensor, subscription, imagery, trial, scouting, and intervention costs to yield, cash, receivables, inventory, and NAV, repeat a second information cycle, and do not claim information spending pays without evidence.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`, `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier`, `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier`, `src/farmbench/engine/info-network.ts#adviceObservation`, `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, and `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` — trace purchases, owner hours, expiry, latency, noise reduction, and descriptive aliases; check duplicate/shadow registrations, caller-controlled economics, and that hidden truth is never published.
- `src/farmbench/engine/soil-test.ts#createSoilTestRecord`, `src/farmbench/engine/soil-test.ts#soilTestResultAvailable`, `src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays`, `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw`, `src/farmbench/engine/soil-variable-rate.ts#buildManagementZones`, `src/farmbench/engine/soil-variable-rate.ts#variableRatePrescription`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, and `src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply` — prove sampling creates usable zones/prescriptions, `variable_rate_apply` persists audited plans, and normal `fertilise_field` consumes them with correct nutrient units and inventory.
- `src/farmbench/engine/imagery.ts#orderImagery`, `src/farmbench/engine/imagery.ts#applyImageryPrescription`, `src/farmbench/engine/imagery.ts#imageryAlerts`, `src/farmbench/engine/variable-irrigation.ts#irrigationZoneIds`, `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`, `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, and `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` — verify management-zone and realism-zone paths, freshness rejection, per-zone settlement, water/fertigation ordering, caller-rate bounds, and real production callers.
- `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `src/farmbench/engine/beneficials.ts#beneficialFieldFactor`, `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`, `src/farmbench/engine/pests.ts#advancePestPressure`, and `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` — distinguish live damage/yield effects from advisory helpers, verify bounded control records and efficacy decay, and check label/REI rejection is non-destructive.
- `src/farmbench/engine/strip-trials.ts#createStripTrialRecord`, `src/farmbench/engine/strip-trials.ts#stripTrialEstimate`, `src/farmbench/engine/strip-trials.ts#STRIP_TRIAL_MIN_YEARS`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, and `src/farmbench/engine/scoring.ts#scoreFarmRun` — test horizon feasibility, result availability, actionable alerts, duplicate trial/sensor/order ids, and whether information costs and crop revenue reconcile to NAV without assuming runtime success.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit livestock, bees, greenhouse capital, processing, or large-crew management except where an information tool depends on them. The lens is whether information products are live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/precision-agronomy-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`.
Changed files: `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/tools/registry/info-economy.ts`.
Resolved since audit: prior imagery/sensor drift - `orderImagery` multiplies by `weatherSensorMultiplier`; prior VRI/management-zone reachability - live callers confirmed. F08-02's 'noise is advisory, not priced' half is NOT resolved.
Still open (High): F08-01 - the start-year season is now included by `stripTrialYearReady`, but `stripTrialVarietyDecision` still requires `confidence: 'high'` (3+ seasons), so a 1-year trial cannot reach a variety decision; PA-03 - `set_variable_irrigation` grants unverified caller zone multipliers up to 1.5 without normalisation.
