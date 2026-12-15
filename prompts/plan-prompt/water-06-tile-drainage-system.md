# Prompt: tile drainage system (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the field's tile drainage system (`DEFAULT_TILE_SYSTEM`: 15 m spacing, 1.1 m depth, 12 mm/day coefficient, 95,000¢/acre)**. This is distinct from the tiling contractor (a hireable provider) and from a ditch asset. The question is whether **one tile system** is simulated end to end: installation cost and validation, the daily drainage and waterlogging relief, the trafficability gain, condition decay, the blowout and blocked-outlet penalties, the storm blowout probability, the 8%-of-install repair, the annual maintenance, and the Night effects on field water.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md` — Water rights; Irrigation timing; Irrigation hazards and frost; Water operations; Drainage; Farm utilities.
- `lat.md/catalog-domains.md` — Water, sensors and contracts; `src/farmbench/catalog/water.ts` source selection.
- `lat.md/weather.md`, `lat.md/crops.md` — Daily weather, drought severity, frost, crop stage weights and water stress.
- `lat.md/information-programs.md`, `lat.md/scoring.md`, `lat.md/finance-night.md` — Sensor advice, Night posting and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Exposed water, irrigation and repair tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for tile drainage system is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season that installs and maintains tile drainage on one field. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent prices and installs the grid, watches waterlogging and trafficability improve, suffers a seeded blowout or blocked outlet, repairs inside the window, pays annual maintenance and verifies the field water state. The tile system is physical, decaying state, not a drainage-service strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for tile drainage system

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

1. **Identity and field state.** A tile system is per-field drainage state, not a catalog water source. Verify `DEFAULT_TILE_SYSTEM` (15 m spacing, 1.1 m depth, 12 mm/day coefficient, 95,000¢/acre), `validateTileSystem` and `get_drainage_status` expose the installed grid, its condition and its effective coefficient from persisted state.

2. **Installation and validation.** Verify `validateTileSystem` rejects an out-of-range spacing, depth or coefficient and that `installTile` charges 95,000¢/acre from state, writes the grid to the field and posts cash once. Check a failed installation posts nothing and a second installation is a specific rejection rather than a doubled grid.

3. **Drainage feasibility and soil-water gates.** Verify `tileDrainageForSoilWater` applies the 12 mm/day coefficient, `effectiveDrainageCoefficientMmPerDay` cuts it to ×0.15 on blowout and ×0.25 on a blocked outlet, and `tileReopensField` only reopens a field at soil temperature ≥2 °C. Check each gate is a specific, non-destructive rejection with an actionable next tool.

4. **Waterlogging and trafficability.** Verify `drainedWaterloggingFactor` (WFPS onset 0.55, full 0.8) and `drainageTrafficabilityGain` (cap 0.25) change persisted soil water and field trafficability, and that an undrained control field stays waterlogged. A coefficient that only appears in a status view is a finding.

5. **Condition, maintenance and decay.** Verify `decayTileCondition` (0.015/yr, floor 0.35), `lastTileInspectionDay`, `tileAnnualMaintenanceCents` (250¢/acre) and `waterwayAnnualMaintenanceCents` (1,200¢/acre) are live at Night, and that a degraded grid visibly drains less rather than keeping a nominal coefficient.

6. **Yield effect and uniformity.** Distinguish the advisory `yield.ts#waterStressFactor` (no production caller) from the live `soil.ts#waterStress` that reaches yield. Verify `pivotUniformityFactor` (≥85% → 1, else `max(0.5, 0.55+pct/200)`), `walkPivotInspection`, `setVariableIrrigation`/`variableIrrigationFactor` and `sensorIrrigationAdvice` (noisy, hidden moisture) are wired where claimed, and that a clogged or out-of-uniformity pivot visibly costs yield on the fields served by the source.

7. **Blowout, blowout repair and waterway.** Verify `tileBlowoutProbability`/`stormTileBlowoutProbability` are seeded, `applyTileBlowout` cuts the coefficient, `repairTileBlowout` charges 8% of install and restores it, and `waterwayConveyanceShare`/`waterwaySedimentLossKgHa` (cap 5,000) route the excess water. Require each failure to be observable and recoverable.

8. **Setbacks and environmental gates.** Verify `fieldWaterSetbackCheck` (well <30 m & >15 mm; water <10 m & >20 mm; house <15 m & >25 mm; efficacy 0.7 on breach) is consumed at settlement and that `fieldWaterBudgetView` is correctly treated as a read-only advisory reader (exposed on `get_field_status`) rather than a gate. A documented reader that never gates an action is a finding, not a pass.

9. **Drainage interaction.** Verify `tileDrainageForSoilWater`, `drainedWaterloggingFactor`, `drainageTrafficabilityGain`, `effectiveDrainageCoefficientMmPerDay` (blowout ×0.15, blocked outlet ×0.25) and `setDrainageOutlet` change the same field water state the right irrigates, so over-irrigation and blocked drainage compound rather than cancel silently.

10. **Observation and alerts.** Verify `get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`, `buildObservation` and the winterisation/burst alerts disclose the right's limit, remaining litres, drought cut, due winterisation and the next enabling tool; hidden scarcity is a real agent-friction finding.

11. **Ledger, NAV and settlement.** Verify `advanceWaterOpsNight`, `applyIrrigateCompletion`, `irrigate_field`, `winterise_irrigation`, `manage_water_ops` and the power/fuel posting charge integer litres and cents once, that a denied irrigation posts no cash, and that the right or source contributes correctly to NAV or obligations.

12. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day tile year through `validateTileSystem`, `installTile` at 95,000¢/acre, 250¢/acre annual maintenance, a seeded `tileBlowoutProbability`/`applyTileBlowout` and `repairTileBlowout` at 8% of install, condition decay (`lastTileInspectionDay`, floor 0.35) and `drainageNightEffects`, against the waterlogging and trafficability recovered. Repeat a second season to prove grid state and blowout history persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/data/water/water.json`, `src/farmbench/catalog/water.ts#loadWaterCatalog`, `#waterSourceReliableFlowLpm`, `#waterSourceDroughtAvailability`, `#waterSourceCostCents`, `#selectWaterSource` — that the real catalog sources resolve and selection is deterministic over the tile grid.
- `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#wellCapacityMm`, `#checkIrrigationFeasibility`, `#irrigationVolumeLitres`, `#irrigationEnergyCostCents`, `#irrigationStageWeight`, `#irrigationWindowAdvice` — that the right and its gates are live with exact rejection codes.
- `src/farmbench/engine/water-rights.ts#frostPlantingGate`, `#frostProtectionOutcome`, `#winterisationStatus`, `#burstPipeOutcome`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#fieldWaterSetbackCheck`, `#fieldWaterBudgetView` — that hazards are seeded, dated, gated and (where advisory) correctly labelled.
- `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `src/farmbench/tools/registry/water.ts#waterToolEntries` — that tools are exposed once with complete schemas and handlers mutate state.
- `src/farmbench/engine/tile-drainage.ts#tileDrainageForSoilWater`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that water state, cost and consequences survive the tick and year boundary.

## 4b. Live tool-name notes

The helper citations above are historical and stay for traceability. The live registrations are: `sensorIrrigationAdvice` → `schedule_irrigation` (tools/registry/crop-animal-expansion.ts), `walkPivotInspection` → `inspect_pivot` (tools/registry/field-work.ts), `setOutletBlocked` → `manage_water_ops` action=block/unblock (tools/registry/water-operations.ts), and tile repair → `repair_tile` (tools/registry/infrastructure.ts), not `repair_tile_blowout`. `frostGuardActiveOn` is the canonical guard-expiry predicate used by water operations and field status.

## 5. Scope guardrails

Keep scope on the tile grid and the water state it controls. Audit crops, pivots, tiles and power only where a water action directly depends on them. Note that `water-rights.ts#fieldWaterBudgetView` (read by `get_field_status`) and `#frostGuardActiveOn` (used by water operations and field status) are live readers, while `yield.ts#waterStressFactor` and `timing-curves.ts#lodgingLossFactor` are documented advisory helpers; confirm or refute this from source rather than assuming the prose. Beware doc drift: `applyWinteriseCompletion` is described as integration-owned but does have live callers.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/water/tile-drainage-system/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`, `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays`, `src/farmbench/engine/soil.ts#coverFractionForField`.
Changed files: `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/calibrated-weather.ts`, `src/farmbench/engine/events.ts`.
Resolved in current source (do not re-report as open):
- Blowout risk derives from `slopePctForField` and `coverFractionForField` via `blowoutProbabilityForField` rather than a hardcoded status slope.
- Setback distances come from `fieldSetbackDistancesFromFeatures`/`withFieldSetbacks`.
- Drainage decay, maintenance, ponding and trafficability are written at Night by `drainageNightEffects` (`automation.ts#advanceDrainageNight`), and flood trafficability uses `majorFloodTrafficabilityDays`.
Remaining caveat: TD-01 (installed tile capital absent from NAV), TD-02 (winterisation alert/`dueCount` on dryland fields), TD-03 (`lastTileInspectionDay`/`lastTileInspectionYear` have no reader or inspection action), TD-04 (annual maintenance posts with no cash guard) and TD-05 (`install_tile` ignores its design arguments) remain open. No runtime probe was performed.
