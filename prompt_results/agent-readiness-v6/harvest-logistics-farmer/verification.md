# Verification — harvest-logistics farmer

**Re-run metadata:** 2026-11-28, current source commit `b170effbbb0f7473ba89e2949e8633039fece41e`. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks).

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/tool-domains.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`, `lat.md/scoring.md`, root `README.md`, `CHANGELOG.md`. Lat semantic search unavailable; direct reads used.

## Source modules read or symbol-inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY:579-633`, `#validationSchemaFor:234-253`, `#fallbackInputSchema:256-269`, `#VALIDATION_ARG_KEYS:418-433`; `runner/tool-validation.ts:43-76`; `runner/dispatcher.ts:1291`; `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:909`, `#COMMON_TOOL_ARG_KEYS:704-862`; `tools/registry-types.ts#normalizeToolArgKeys:357+`.
- `tools/registry/harvest-logistics.ts` (full: cart `:35-51`, crew `:53-90`, straw `:91-109`, status `:110-126`); `tools/registry/machinery.ts#hire_contractor`; `tools/registry/community.ts#get_reputation/#get_community`; `tools/registry-work-order-harvest.ts#handHarvestCrewCovers:48-60`, gate `:491`.
- `engine/harvest-logistics.ts#assignGrainCart:80-114`, `#bookCustomCrew:117-204`, `#setStrawFate:207-224`, `#harvestLogisticsAlerts:227-242`; `engine/contractor-capacity.ts`; `engine/coop-system.ts#settleDueContractorBookings`; `engine/scheduler/capacity.ts#capacityResourcesForState`; `engine/scheduler/index.ts#createSchedulerSystem`; `engine/machinery-system.ts`; `engine/crop-completion.ts#residueKgHaForHarvest/#applyCropWorkOrderCompletion`; `engine/reputation.ts#adjustReputation`; `engine/state/invariants-extra.ts:986-987`; `engine/observe.ts#buildObservation`; `engine/state/invariants.ts`; `engine/scoring.ts`.

## Method

Traced registry → schema/availability → validation → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants by direct reads. Direct string scans proved `cartId`, `cartCapacityBu`, `crewId`, `fate` absent from both schema vocabulary files. Whole-tree searches confirmed starvation/straw-fate consumers and the live `handHarvestCrewCovers` gate. No dispatcher run, `bun test`, check chain or live provider.

## Evidence classes used

**source-verified** for current traces; **committed-artifact** for `lat.md/`/root docs; **historical** for prior text; no **runtime-probed** evidence.

## Re-status of prior findings

- **V33-01 — STILL OPEN (High, restated).** Caller-capacity mechanism resolved by schema closure; alert-only starvation remains.
- **V33-02 — FIXED (re-verified).** Recorded crews gate hand-harvest work orders.
- **V33-03 — STILL OPEN (High, escalated from Medium).** Straw fate now unsettable at the dispatcher and still unconsumed.

## Unresolved checks / blockers

No fixed-seed 365-day run; terminal scheduler, ledger, inventory, NAV and persona profitability not runtime-probed.

## Caveat

Source snapshot only; nothing outside this folder was modified. Source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`; changed files `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/crop-operations.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
