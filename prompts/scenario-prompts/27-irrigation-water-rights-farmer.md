# Prompt: The irrigation and water-rights farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an irrigation-first crop farmer** whose edge is water — acquiring rights, scheduling stage-weighted irrigations within well capacity, running variable-rate and fertigation passes, arming frost protection, and winterising before burst-pipe season. The purpose is to find out whether this narrower water tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Focus especially on:

- `lat.md/land-water.md` — Water rights, Irrigation hazards and frost, Irrigation timing, Farm utilities, Water operations.
- `lat.md/crops.md` — Soil, Crop development, Yield and harvest; `lat.md/weather.md` — Daily weather, Forecasts, Field weather, Work windows.
- `lat.md/crop-operations.md` — Nutrient uptake and settlement, Hauling and storage, Valuation and moisture.
- `lat.md/finance.md` — Ledger, Night settlement; `lat.md/scoring.md` — NAV and outcomes.
- `lat.md/tool-catalog.md` — Field and animals, Info, compliance, and systems, Crop and animal expansion; `lat.md/tool-plumbing.md` — Work-order variants, System tool groups; `lat.md/tool-domains.md` — Schema fallbacks, Argument normalization.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation map and prior-audit leads only; re-derive every status from source.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what an irrigating farmer is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this irrigated farm and turning a profit. The agent acquires water rights within annual limits, schedules irrigations by crop-stage weight and well capacity, sets per-zone VRI multipliers and fertigation pairs, arms frost protection on freeze nights, services the pivot, tracks energy cost, and winterises before the deadline. It does not expand land, run livestock, trade derivatives, or chase premiums — water timing is the whole edge, and unlike the dryland stress lens it operates with water available but constrained. Do not invoke a live model provider without explicit operator authorization.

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

1. **Orientation** — `get_water_status` (`*`), `get_field_status` (`*`), `get_weather_forecast` (`*`), `get_climate` (`*`), and `get_upcoming_obligations` (`*`): verify rights, wells, annual use, drought-adjusted flow, stage windows, frost outlook, energy costs, the payable wall, and the next enabling tool are visible before water is committed.
2. **Rights** — `buy_water_right` (`M/A/E`) with `fieldId`, catalog `sourceId`, acres, years, and any capacity-regression acknowledgement; `test_well` (`M/A/E`) for condition/service. Trace the handler-computed purchase price from catalog source limits/flow and acres, annual cap, reliable-flow/drought math, right/well IDs, cash/land posting, and NAV; do not describe this as an `acquireWaterRight` public tool.
3. **Scheduling** — `irrigate_field` (`M/A/E`) for bounded millimetres and machine/operator binding; `schedule_irrigation` (`M/A/E`) for noisy sensor advice; `inspect_pivot` (`*`) for uniformity/service. Verify proposed orders have an activation path, well/pump failures and setbacks reject safely, stage-weighted demand and energy post on completion, and retries cannot double-count water.
4. **Precision water** — `set_variable_irrigation` (`M/A/E`) for bounded per-zone multipliers and `schedule_fertigation` (`M/A/E`) for paired irrigation/fertilizer orders. Trace VRI settlement, sensor uncertainty, inventory/cash prerequisites, activation of both orders, and rollback if the fertilizer leg cannot be booked; caller zone maps must not fabricate hidden moisture.
5. **Frost and winter** — `manage_water_ops` (`M/A/E`, `frost`/`pivot`/`outlet`/`status`), `winterise_irrigation` (`M/A/E`), and `plant_field` (`*`) frost gates/overrides. Verify same-day frost-arm resolution at Night, actual-temperature outcomes, pivot service, controlled drainage, day-280 winterisation, burst-pipe refusal/repair recovery, and that alerts arrive before the freeze.
6. **Settlement** — trace irrigation completion into soil water, ET/Ky yield, waterlogging/drainage, nutrient uptake, pumping-energy ledger entries, right/well NAV, and the eventual graded lot. Compare sale outlets for identical moisture/quality/lien/delivery gates and verify saved water cannot be counted twice through VRI and stage weighting.
7. **Profit** — determine whether the recorded 365-day irrigated year pays for rights, pumping, service, frost protection, winterisation, and avoided stress loss. Separate technical support from persona economics, repeat a second irrigation cycle, and verify terminal water, ledger, NAV, and invariants rather than inferring profit from a reference farm.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Across the loop, explicitly test caller-trusted economics, unit/quantity integrity, duplicate IDs/registrations, parity of every applicable sale outlet's gates, and rejection/retry/recovery paths. Specifically verify:

- Registry and schema ownership: `src/farmbench/tools/registry/water.ts#waterToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, and `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; compare every action/alias with `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`.
- Rights and completion: `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `src/farmbench/engine/water-rights.ts#applyWinteriseCompletion`, `src/farmbench/engine/water-rights.ts#fieldWaterBudgetView`, and `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; follow right/well/event state, annual limits, energy, and next-tick invariants.
- Precision and paired orders: `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `src/farmbench/engine/variable-irrigation.ts#settleVariableIrrigation`, `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, and `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`; verify the two `schedule_fertigation` legs share a real activation and settlement path.
- Night and hazard execution: `src/farmbench/engine/water-operations.ts#armFrostProtection`, `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `src/farmbench/engine/water-operations.ts#servicePivot`, `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `src/farmbench/engine/labor-system.ts#createLaborSystem`, `src/farmbench/engine/water-rights.ts#frostProtectionOutcome`, `src/farmbench/engine/water-rights.ts#winterisationStatus`, and `src/farmbench/engine/water-rights.ts#burstPipeOutcome`.
- Agronomic effect and observation: `src/farmbench/engine/yield.ts#etDeficitYieldFactor`, `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `src/farmbench/engine/soil.ts#waterStress`, `src/farmbench/engine/soil.ts#isTrafficable`, `src/farmbench/engine/observe.ts#buildObservation`, and `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`; reconcile advice, persisted water, alerts, and yield without exposing hidden moisture.
- Dispatcher/schema path: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit rainfed agronomy depth, livestock water beyond stock checks, land acquisition, or market trading except where an irrigation decision depends on them. The lens is whether constrained water is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/irrigation-water-rights-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/water-rights.ts#boundedFieldSetback`, `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`.
Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/variable-irrigation.ts`, `src/farmbench/tools/registry/water-operations.ts`.
Resolved since audit: none - every prior irrigation finding still reproduces in current source.
Still open (High): F27-01 - `settleVariableIrrigation` acreage-weights zone depth but charges rights for the full ordered millimetres, so two equal zones receive half the paid water.
