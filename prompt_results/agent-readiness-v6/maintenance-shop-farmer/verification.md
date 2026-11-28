# Verification — maintenance-shop farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/machinery-labor.md`
- `lat.md/scheduler.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/scoring.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/tool-domains.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/state-model.md`
- `lat.md/architecture.md`
- `lat.md/weather.md`
- `lat.md/invariants.md`
- `README.md`
- `CHANGELOG.md`
- `docs/reference/scripted-year-baseline.json` (lens-id check)

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
- `#availableToolsForState`
- `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/shop.ts#shopToolEntries`
- `src/farmbench/engine/shop.ts#orderParts:124`
- `#onHandParts:182`
- `#maintenanceDue:204`
- `#openRepairJob:233`
- `#completeRepairJob:330`
- `#DEFAULT_SHOP_BAY_HOURS:35`
- `src/farmbench/engine/machinery.ts#repairDowntimeDays`
- `#readyTickAfterDays`
- `#machineMaintenanceCostCents:223`
- `#applyMachineWear:232`
- `#breakdownHazard:266`
- `#rollBreakdown:340`
- `#fullConditionValueCents:395`
- `#withRecomputedResale:453`
- `#machineGrounded:578`
- `#repairQuoteCents:855`
- `#dealerRepairQuoteCents`
- `#machineSaleQuoteCents`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`
- `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`
- `#applyMachineOdometer:1501`
- `#applyMachineLayUp:1582`
- `#MACHINE_LAY_UP_NOTICE:1499`
- `#machineryNeglectUpliftWithLedger`
- `src/farmbench/engine/fuel-pricing.ts#fuelDeliveryCostCents`
- `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry`
- `src/farmbench/tools/registry/finance.ts#get_upkeep:660`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/shop.ts#shopAlerts`
- `src/farmbench/engine/events.ts:519`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- MSH-10 — STILL OPEN (source-verified + committed-artifact). `lifecycle-drivers-environmental.ts:1589` re-read after the 2026-11-28 commits; no shop lane exists.
- MSH-12 — STILL OPEN (source-verified). `events.ts:519` still writes raw `condition: 0`; no `withRecomputedResale` import/caller in that path.
- MSH-06 — STILL OPEN (source-verified). `finance.ts:682` still gates `debtByCategory` on `realism_v1`.
- MSH-08 — STILL OPEN (source-verified). `shop.ts:35` still fixes bay hours at 16 with no upgrade seam.
- MSH-13 — RESOLVED (re-verified). Symbols now exist; prior 'absent' status is historical.
- MSH-05 — CLOSED (re-verified). `maintenanceDue` (`shop.ts:204`) exposes `hoursUntilService`/`dueInHours`.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
