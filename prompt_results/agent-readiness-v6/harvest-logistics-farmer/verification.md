# Verification — harvest-logistics farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks).

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`
- `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`, `lat.md/scoring.md`
- Root `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY/providerVisibleTools/exportToolSchemas/availableToolsForState`; `runner/tool-validation.ts#validateToolArgs`; `tools/registry-types.ts#normalizeToolArgKeys`; `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` / cart `:38` / crew `:63` / straw `:101`
- `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` / `hire_contractor` / `cancel_contractor_booking` / `get_contractor_market`
- `src/farmbench/tools/registry/community.ts#get_reputation:289` / `#get_community:357`
- `src/farmbench/tools/registry-work-order-harvest.ts#handHarvestCrewCovers:48-60` / crew gate `:485-509`
- `src/farmbench/engine/harvest-logistics.ts#assignGrainCart:80-104` / `#bookCustomCrew:117` / `#setStrawFate:207-224` / `#harvestLogisticsAlerts:227-236`
- `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote:309` / `#bookContractor:352` / `#cancellationPenaltyFromCostCents:456` / `#reputationAdjustedContractorCapacityPct:483`
- `src/farmbench/engine/coop-system.ts#settleDueContractorBookings:886`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState:193`; `scheduler/index.ts#createSchedulerSystem`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`; `machinery.ts#machineFuelBurnL:1280` / `#applyMachineWear:232`
- `src/farmbench/engine/crop-completion.ts#residueKgHaForHarvest:487,1356` / `#applyCropWorkOrderCompletion`; `crop-operations.ts#applyFieldOperationCompletion`; `state/field-state.ts#FieldState:55`
- `src/farmbench/engine/reputation.ts#adjustReputation:199`; `state/invariants-extra.ts#assertHarvestLogisticsState:968`; `observe-views.ts:1701`
- `src/farmbench/engine/observe.ts#buildObservation`; `state/invariants.ts#assertStateInvariants`; `scoring.ts#computeNav/#scoreFarmRun`

## Method

Traced `TOOL_REGISTRY` → visibility/schema/availability → validation/normalization → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants by direct reads. Whole-tree searches confirmed cart starvation consumers and straw-fate consumers. Re-opened the crew path and confirmed the new `handHarvestCrewCovers` production caller.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs and root `README.md`/`CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **V33-01 — STILL OPEN (High):** cart capacity still caller-authored; starvation still alert-only.
- **V33-02 — FIXED:** recorded crews gate hand-harvest work orders; machine-harvest residual advisory-only.
- **V33-03 — STILL OPEN (Medium):** straw fate still advisory.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal scheduler, ledger, inventory, NAV and persona profitability not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only. Other agents may edit source in parallel; no source, test, config, catalog, golden artifact or `lat.md/` file was modified. A source-only audit cannot assert dispatcher success or persona profitability.
