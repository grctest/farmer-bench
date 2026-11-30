# Verification — maintenance-shop farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD). Prior v6 deliverables were at `b22a8a34`; commits `2d7e676d`, `54238115`, `9fe6429a`, `d2ebf4c0`, `b170effb` landed afterwards. All 10 deliverable files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json` (lens-id and seed-profitability check).

## Source modules read or symbol-inspected (source-verified)

`tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState/#exportToolSchemas`; `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`; `runner/tool-validation.ts#validateToolArgs`; `runner/dispatcher.ts#invokeTool`; `tools/registry/shop.ts#shopToolEntries`; `engine/shop.ts#orderParts/#onHandParts/#maintenanceDue/#openRepairJob/#completeRepairJob/#DEFAULT_SHOP_BAY_HOURS`; `engine/machinery.ts#repairDowntimeDays/#readyTickAfterDays/#machineMaintenanceCostCents/#applyMachineWear/#breakdownHazard/#rollBreakdown/#fullConditionValueCents/#withRecomputedResale/#machineGrounded/#repairQuoteCents/#dealerRepairQuoteCents/#machineSaleQuoteCents`; `tools/registry/machinery.ts#machineryToolEntries`; `tools/registry/machinery-repair.ts#repairToolEntries`; `tools/registry/machinery-logistics.ts#refuelToolEntry`; `engine/machinery-system.ts#createMachinerySystem/#applyMachineOdometer/#applyMachineLayUp/#MACHINE_LAY_UP_NOTICE`; `engine/fuel-pricing.ts#fuelDeliveryCostCents`; `tools/registry/finance.ts#get_upkeep`; `engine/events.ts:706`; `engine/shop.ts#shopAlerts`; `engine/observe.ts#buildObservation`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; and the new `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES/#personaLotLane/#gateDirectValueLaneSeams`, `runner/lifecycle-drivers-environmental.ts:1746`, `runner/scenario-library.ts#runV6PersonaCounterfactuals`.

## Method

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only. Each prior finding's exact symbol was re-opened at `b170effb`; helper callers were searched directly to distinguish live seams from advisory-only helpers.

## Evidence classes used

**source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live provider was run. Source-derived arithmetic can establish a defect; it cannot establish dispatcher success.

## Re-status of prior findings

- MSH-10 — **RESOLVED** (source-verified + committed-artifact): a `v6-maintenance-shop-farmer` lane now exists (`persona-lanes.ts:63`) and is wired into `V6_PERSONA_LENSES` (`:1746`) and `runV6PersonaCounterfactuals` (`scenario-library.ts:847`). It is an admitted `proxy:true` 90-day synthetic-lot lane, not a priced decision lane.
- MSH-12 — **STILL OPEN** (`events.ts:706`). MSH-06 — **STILL OPEN** (`finance.ts:696`). MSH-08 — **STILL OPEN** (`shop.ts:35`).
- MSH-13, MSH-05 — **RESOLVED/CLOSED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals and the new proxy persona lanes price a field or a synthetic lot, not this persona's service decision; none establishes uptime-per-dollar viability.

## Caveat

Source snapshot only at `b170effb`. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`; changed files `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/machinery-system.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/tools/registry/machinery.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
