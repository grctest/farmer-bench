# Verification — combine-settings farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/crop-operations.md`, `lat.md/machinery-labor.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/scheduler.md`, `lat.md/finance.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` / `harvest_field:382-390`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` / `schedule_maintenance:1644`
- `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry:31`; `machinery-repair.ts#repairToolEntries:45`; `machinery-logistics.ts#calibrateToolEntry:110/#refuelToolEntry:487`; `shop.ts#shopToolEntries:26`
- `src/farmbench/tools/registry-work-order-harvest.ts#createHarvestWorkOrder` / `mismatchOverride:219-252` / settings bounds `:354-395`
- `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/engine/harvest.ts#combineLossFromSettings:248` / `#headerMismatchOutcome:347` / `#rockIngestionOutcome:410` / `#harvestToInventory:547`
- `src/farmbench/engine/machinery.ts#combineRotorLossPct:1374` / `#crackedGrainDockPct:1403` / `#repairMachine:360` / `#repairQuoteCents:855` / `#machineGrounded:578` / `#coldStartFailureRisk:1307`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` / double-count guard `:1270-1288`
- `src/farmbench/engine/calibrated-livestock.ts#axleLimitLb:499`
- `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct` / `#moistureCoupledHarvestLossPct:373`
- `src/farmbench/engine/work-windows.ts#assessWorkWindow:122` / `#workWindowAlerts:221`; `soil.ts#isTrafficable:630`; `workforce.ts#workerSkillFactor:1114`
- `src/farmbench/engine/scheduler/machine-capability.ts:710`; `crop-completion.ts#applyCropWorkOrderCompletion` / `combineLossApplied:2217`
- `src/farmbench/engine/observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav/#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → visibility/schema/availability → validation/normalization → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants by direct reads. Re-opened each prior finding's exact symbol; confirmed the rejection field removal and the double-count guard.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **V32-01 — STILL OPEN (Low):** `harvest_field` still has no input schema.
- **V32-02 — STILL OPEN (Low, verified guard):** flag still prevents double application.
- **V32-03 — FIXED:** rejection no longer displays `mismatchLossPct`; priced loss is an explicit acknowledged decision.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal ledger, inventory, NAV and persona profitability not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona profitability.
