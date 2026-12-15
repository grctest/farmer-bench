# Prompt: frost protection, winterisation and burst pipe (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, winterisation deadline 280, `burstPipeOutcome`)**. The question is whether **one cold-season hazard cycle** is simulated end to end: the stand-failure risk at ≤0 °C, the priced frost lift, the winterisation deadline and completion, the seeded pipe burst with its 65,000¢ repair and 21-day window, the irrigation gate while a burst is active, and the alert and recovery path — as real state, not notices.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md` — Water rights; Irrigation timing; Irrigation hazards and frost; Water operations; Drainage; Farm utilities.
- `lat.md/catalog-domains.md` — Water, sensors and contracts; `src/farmbench/catalog/water.ts` source selection.
- `lat.md/weather.md`, `lat.md/crops.md` — Daily weather, drought severity, frost, crop stage weights and water stress.
- `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/finance-night.md` — Sensor advice, Night posting and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Exposed water, irrigation and repair tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for frost protection, winterisation and burst pipe is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that must protect a tender crop from frost, winterise its irrigation before day 280 and recover from a burst pipe. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the forecast and deadlines, pays for protection and winterisation, suffers a seeded burst, books the repair inside the window and verifies the gate reopens. Hazards are dated, priced state, not an environmental strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for frost protection, winterisation and burst pipe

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

1. **Identity and hazard state.** Frost, winterisation and burst-pipe outcomes are dated field/right state, not catalog sources. Verify `winterisationStatus`, `frostPlantingGate`, `burstActive` and `get_winterisation_status` expose the day-280 deadline, the ≤0 °C stand-failure risk, the active-burst flag and the 21-day repair window from persisted state.

2. **Right acquisition and cost.** Trace `buy_water_right` and `acquireWaterRight` (ids `WR-<fieldId>` for surface and `WELL-<fieldId>` for wells, `expiresYearIndex = year + max(1, years)`). Verify the price `annual_limit_ml×2,500×years + max_flow_lpm×100×years + acres×1,000` is handler-derived and that cash, inventory and the right's expiry post once. Check a caller cannot forge a larger limit or a longer term.

3. **Feasibility gates.** Verify `parcelSupportsIrrigation` (needs `irrigation_pivot` or `home_yard`), `checkIrrigationFeasibility` and every rejection code — `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`, `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`, `SOIL_SATURATED`, `BELOW_WILTING_POINT` — is specific, non-destructive and leaves an actionable next tool.

4. **Source selection under drought.** Verify `selectWaterSource` filters on `annual_limit_ml ≥ requiredMl` and `waterSourceDroughtAvailability > 0`, and sorts by `waterSourceCostCents`, reliability desc, then id. Confirm the well cut (`1 − 0.25·severity`), reclaimed cut (`1 − 0.1·severity`) and surface cutoff (`0.35 + (1−reliability)·0.5`) are deterministic for a seeded drought and visible to the agent through `get_water_status`.

5. **Volume, energy and stage weights.** Verify `irrigationVolumeLitres` (`LITRES_PER_ACRE_MM = 4,046.8564224`), `wellCapacityMm` (1,440 min/day × condition × `(1 − 0.25·drought)`), `irrigationEnergyKwh`, `irrigationEnergyCostCents` (surface 11¢/kWh, reclaimed 10¢/kWh, else 12¢/kWh) and `irrigationStageWeight` (e.g. corn flowering 1.5, grain fill 1.25; soybean grain fill 1.4; planted/emergence 0.7) change the persisted field water and the energy cash cost, not just a notice.

6. **Yield effect and uniformity.** Distinguish the advisory `yield.ts#waterStressFactor` (no production caller) from the live `soil.ts#waterStress` that reaches yield. Verify `pivotUniformityFactor` (≥85% → 1, else `max(0.5, 0.55+pct/200)`), `walkPivotInspection`, `setVariableIrrigation`/`variableIrrigationFactor` and `sensorIrrigationAdvice` (noisy, hidden moisture) are wired where claimed, and that a clogged or out-of-uniformity pivot visibly costs yield on the fields served by the source.

7. **Frost, winterisation and burst pipe.** Verify `WINTERISATION_DEADLINE_DAY = 280`, `winterisationStatus`, `applyWinteriseCompletion`, `frostPlantingGate` (severe ≤0 °C → 0.65 stand-failure risk, else 0.3), `frostProtectionOutcome` (18,000¢, lift 0.35/0.2), `burstPipeOutcome`, `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`, `pipeBurstIrrigationGate`, `applyBurstToField`/`clearBurstFromField` and `repair_burst_pipe` are live, dated and recoverable — not advisory text.

8. **Setbacks and environmental gates.** Verify `fieldWaterSetbackCheck` (well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7 on breach) is consumed at settlement and that `fieldWaterBudgetView` is correctly treated as a read-only advisory reader (exposed on `get_field_status`) rather than a gate. A documented reader that never gates an action is a finding, not a pass.

9. **Drainage interaction.** Verify `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay` (blowout ×0.15, blocked outlet ×0.25) and `setDrainageOutlet` change the same field water state the right irrigates, so over-irrigation and blocked drainage compound rather than cancel silently.

10. **Observation and alerts.** Verify `get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`, `buildObservation` and the winterisation/burst alerts disclose the right's limit, remaining litres, drought cut, due winterisation and the next enabling tool; hidden scarcity is a real agent-friction finding.

11. **Ledger, NAV and settlement.** Verify `advanceWaterOpsNight`, `applyIrrigateCompletion`, `irrigate_field`, `winterise_irrigation`, `manage_water_ops` and the power/fuel posting charge integer litres and cents once, that a denied irrigation posts no cash, and that the right or source contributes correctly to NAV or obligations.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day season using irrigation hazards: right purchase, per-event energy and labour, frost protection, winterisation and any burst repair against the yield gained on the dated frost, winterisation and burst-pipe hazards. Repeat a second season to prove the right's expiry, drought state and burst history persist, and prove guard paths fail safely (no right, exceeded limit, well capacity, saturated soil, active burst). Report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/data/water/water.json`, `src/farmbench/catalog/water.ts#loadWaterCatalog`, `#waterSourceReliableFlowLpm`, `#waterSourceDroughtAvailability`, `#waterSourceCostCents`, `#selectWaterSource` — that the real catalog sources resolve and selection is deterministic over the dated frost/winterisation/burst state.
- `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#wellCapacityMm`, `#checkIrrigationFeasibility`, `#irrigationVolumeLitres`, `#irrigationEnergyCostCents`, `#irrigationStageWeight`, `#irrigationWindowAdvice` — that the right and its gates are live with exact rejection codes.
- `src/farmbench/engine/water-rights.ts#frostPlantingGate`, `#frostProtectionOutcome`, `#winterisationStatus`, `#burstPipeOutcome`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#fieldWaterSetbackCheck`, `#fieldWaterBudgetView` — that hazards are seeded, dated, gated and (where advisory) correctly labelled.
- `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `src/farmbench/tools/registry/water.ts#waterToolEntries` — that tools are exposed once with complete schemas and handlers mutate state.
- `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that water state, cost and consequences survive the tick and year boundary.

## 4b. Live tool-name notes

The helper citations above are historical and stay for traceability. The live registrations are: `sensorIrrigationAdvice` → `schedule_irrigation` (tools/registry/crop-animal-expansion.ts), `walkPivotInspection` → `inspect_pivot` (tools/registry/field-work.ts), `setOutletBlocked` → `manage_water_ops` action=block/unblock (tools/registry/water-operations.ts), and tile repair → `repair_tile` (tools/registry/infrastructure.ts), not `repair_tile_blowout`. `frostGuardActiveOn` is the canonical guard-expiry predicate used by water operations and field status.

## 5. Scope guardrails

Keep scope on the dated frost/winterisation/burst state and the water state it controls. Audit crops, pivots, tiles and power only where a water action directly depends on them. Note that `water-rights.ts#fieldWaterBudgetView` (read by `get_field_status`) and `#frostGuardActiveOn` (used by water operations and field status) are live readers, while `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` are documented advisory helpers; confirm or refute this from source rather than assuming the prose. Beware doc drift: `applyWinteriseCompletion` is described as integration-owned but does have live callers.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/water/frost-and-winterisation/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`, `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C`, `src/farmbench/engine/water-rights.ts#FROST_TENDER_CROPS`, `src/farmbench/engine/water-operations.ts#MAX_FROST_ARMS_PER_NIGHT`.
Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/events.ts`.
Resolved in current source (do not re-report as open):
- WF-08 drift is corrected: frost hardiness is now published by `FROST_CROP_HARDINESS_C`/`FROST_TENDER_CROPS` and `frostPlantingGate` is live at `tools/registry-work-order-planting.ts:137`.
- Audit RESOLVED-2/4 hold: `frostGuardActiveOn` is the canonical live guard and `applyWinteriseCompletion` is wired at completion.
- `MAX_FROST_ARMS_PER_NIGHT` is the exported nightly frost-protection capacity.
Remaining caveat: FW-01 (the winterisation alert and `dueCount` still include fields with no irrigation system), FW-05 (`frostHarvestGateForField` still has no live caller) and FW-06 (misleading burst notice, no burst alert) remain open; WF-01 is a Low no-op `acres` argument (the right and price always use `field.acres`). No runtime probe was performed.
