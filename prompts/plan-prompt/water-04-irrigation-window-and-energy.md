# Prompt: irrigation window, stage weights and energy (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the irrigation scheduling loop (window advice, stage weights, volume and energy cost)**. The question is whether **one irrigation decision** is simulated end to end: how `irrigationWindowAdvice` and `irrigationStageWeight` choose a day and amount by crop stage, how `irrigationVolumeLitres` and `irrigationEnergyCostCents` turn millimetres into litres and cents at the source-specific tariff, how the field water actually changes, and how the agent sees the window and the bill.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md` — Water rights; Irrigation timing; Irrigation hazards and frost; Water operations; Drainage; Farm utilities.
- `lat.md/catalog-domains.md` — Water, sensors and contracts; `src/farmbench/catalog/water.ts` source selection.
- `lat.md/weather.md`, `lat.md/crops.md` — Daily weather, drought severity, frost, crop stage weights and water stress.
- `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/finance-night.md` — Sensor advice, Night posting and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Exposed water, irrigation and repair tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for irrigation window, stage weights and energy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season scheduling irrigation by crop stage rather than by habit. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the window advice, picks a source under the current drought, applies a stage-weighted amount, pays the energy, and verifies the field water and yield response. Scheduling is a priced operational loop, not a precision-agronomy strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for irrigation window, stage weights and energy

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these water source-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and scheduling.** Irrigation scheduling is a decision loop over the two catalog sources and their dated rights, not a catalog source itself. Verify `irrigationWindowAdvice`/`get_water_status` expose `IRRIGATION_STAGE_WEIGHTS` — corn flowering 1.5 and grain fill 1.25 versus planted/emergence 0.7 — and that the agent can see the current stage weight and the source-specific tariff before committing water.

2. **Right acquisition and cost.** Trace `buy_water_right` and `acquireWaterRight` (ids `WR-<fieldId>` for surface and `WELL-<fieldId>` for wells, `expiresYearIndex = year + max(1, years)`). Verify the price `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` is handler-derived and that cash, inventory and the right's expiry post once. Check a caller cannot forge a larger limit or a longer term.

3. **Feasibility gates.** Verify `parcelSupportsIrrigation` (needs `irrigation_pivot` or `home_yard`), `checkIrrigationFeasibility` and every rejection code — `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` — is specific, non-destructive and leaves an actionable next tool.

4. **Source selection under drought.** Verify `selectWaterSource` filters on the drought-adjusted `annual_limit_ml × availability ≥ requiredMl`, optional daily capacity and `waterSourceDroughtAvailability > 0`, and sorts by `waterSourceCostCents`, reliability desc, then id. Confirm the well cut (`1 − 0.25·severity`), reclaimed cut (`1 − 0.1·severity`) and surface cutoff (`0.35 + (1−reliability)·0.5`) are deterministic for a seeded drought and visible to the agent through `get_water_status`.

5. **Volume, energy and stage weights.** Verify `irrigationVolumeLitres` (`LITRES_PER_ACRE_MM = 4,046.8564224`), `wellCapacityMm` (1,440 min/day × condition × `(1 − 0.25·drought)`), `irrigationEnergyKwh`, `irrigationEnergyCostCents` (surface 11¢/kWh, reclaimed 10¢/kWh, else 12¢/kWh) and `irrigationStageWeight` (e.g. corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; planted/emergence 0.7) change the persisted field water and the energy cash cost, not just a notice.

6. **Yield effect and uniformity.** Distinguish the advisory `yield.ts#waterStressFactor` (no production caller) from the live `soil.ts#waterStress` that reaches yield. Verify `pivotUniformityFactor` (≥85% → 1, else `max(0.5, 0.55+pct/200)`), `walkPivotInspection`, `setVariableIrrigation`/`variableIrrigationFactor` and `sensorIrrigationAdvice` (noisy, hidden moisture) are wired where claimed, and that a clogged or out-of-uniformity pivot visibly costs yield on the fields served by the source.

7. **Frost, winterisation and burst pipe.** Verify `WINTERISATION_DEADLINE_DAY = 280`, `winterisationStatus`, `applyWinteriseCompletion`, `frostPlantingGate` (severe ≤0 °C → 0.65 stand-failure risk, else 0.3), `frostProtectionOutcome` (18,000¢, lift 0.35/0.2), `burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`, `pipeBurstIrrigationGate`, `applyBurstToField`/`clearBurstFromField` and `repair_burst_pipe` are live, dated and recoverable — not advisory text.

8. **Setbacks and environmental gates.** Verify `fieldWaterSetbackCheck` (well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7 on breach) is consumed at settlement and that `fieldWaterBudgetView` is correctly treated as a read-only advisory reader (exposed on `get_field_status`) rather than a gate. A documented reader that never gates an action is a finding, not a pass.

9. **Drainage interaction.** Verify `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay` (blowout ×0.15, blocked outlet ×0.25) and `setDrainageOutlet` change the same field water state the right irrigates, so over-irrigation and blocked drainage compound rather than cancel silently.

10. **Observation and alerts.** Verify `get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`, `buildObservation` and the winterisation/burst alerts disclose the right's limit, remaining litres, drought cut, due winterisation and the next enabling tool; hidden scarcity is a real agent-friction finding.

11. **Ledger, NAV and settlement.** Verify `advanceWaterOpsNight`, `applyIrrigateCompletion`, `irrigate_field`, `winterise_irrigation`, `manage_water_ops` and the power/fuel posting charge integer litres and cents once, that a denied irrigation posts no cash, and that the right or source contributes correctly to NAV or obligations.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day scheduling season through right purchase, per-event volume × tariff, stage-weighted yield gain (flowering 1.5 versus planted 0.7) and the `WATER_RIGHT_EXCEEDED`/`WELL_CAPACITY_EXCEEDED` guard paths. Repeat a second season to prove right expiry and drought state persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/data/water/water.json`, `src/farmbench/catalog/water.ts#loadWaterCatalog`, `#waterSourceReliableFlowLpm`, `#waterSourceDroughtAvailability`, `#waterSourceCostCents`, `#selectWaterSource` — that the real catalog sources resolve and selection is deterministic over the two catalog sources and their rights.
- `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#wellCapacityMm`, `#checkIrrigationFeasibility`, `#irrigationVolumeLitres`, `#irrigationEnergyCostCents`, `#irrigationStageWeight`, `#irrigationWindowAdvice` — that the right and its gates are live with exact rejection codes.
- `src/farmbench/engine/water-rights.ts#frostPlantingGate`, `#frostProtectionOutcome`, `#winterisationStatus`, `#burstPipeOutcome`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#fieldWaterSetbackCheck`, `#fieldWaterBudgetView` — that hazards are seeded, dated, gated and (where advisory) correctly labelled.
- `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `src/farmbench/tools/registry/water.ts#waterToolEntries` — that tools are exposed once with complete schemas and handlers mutate state.
- `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that water state, cost and consequences survive the tick and year boundary.

## 4b. Live tool-name notes

The helper citations above are historical and stay for traceability. The live registrations are: `sensorIrrigationAdvice` → `schedule_irrigation` (tools/registry/crop-animal-expansion.ts), `walkPivotInspection` → `inspect_pivot` (tools/registry/field-work.ts), `setOutletBlocked` → `manage_water_ops` action=block/unblock (tools/registry/water-operations.ts), and tile repair → `repair_tile` (tools/registry/infrastructure.ts), not `repair_tile_blowout`. `frostGuardActiveOn` is the canonical guard-expiry predicate used by water operations and field status.

## 5. Scope guardrails

Keep scope on the two catalog sources and their rights and the water state it controls. Audit crops, pivots, tiles and power only where a water action directly depends on them. Note that `water-rights.ts#fieldWaterBudgetView` (read by `get_field_status`) and `#frostGuardActiveOn` (used by water operations and field status) are live readers, while `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` are documented advisory helpers; confirm or refute this from source rather than assuming the prose. Beware doc drift: `applyWinteriseCompletion` is described as integration-owned but does have live callers.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/water/irrigation-window-and-energy/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/weather.ts#cropCoefficient`, `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`.
Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/events.ts`.
Resolved in current source (do not re-report as open):
- WF-02 is resolved: `fieldSetbackDistancesFromFeatures` produces the distance inputs consumed by `waterSetbackGate`.
- `cropCoefficient`/`CROP_COEFFICIENT_STAGE_BANDS` are the stage-banded ET authority and `etWaterQualityCounterfactual` is a named settlement diagnostic.
- Audit RESOLVED-5/6 hold: capacity clamp and ignored caller tariff overrides are disclosed.
- IEW-03 doc drift is corrected here: `fieldWaterBudgetView` and `frostGuardActiveOn` are live readers; only `yield.ts#waterStressFactor` is advisory.
Remaining caveat: IEW-01 (the surface/reclaimed drought cutoff is applied at purchase and selection, but only the 25% well cut reaches feasibility and settlement) and IEW-02 (energy is economically negligible at the published kWh/ML and ¢/kWh) remain open; WF-01 is a Low no-op `acres` argument (the right and price always use `field.acres`). No runtime probe was performed.
