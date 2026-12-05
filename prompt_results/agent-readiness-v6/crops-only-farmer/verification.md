# Verification — crops-only farmer (source-only)

## Method

Manual source audit only (read/glob/grep + lat tools). No shell, tests, lint, or runtime probes; nothing outside `prompt_results/agent-readiness-v6/crops-only-farmer/` modified. The prompt-named lat docs `agent-readiness.md`/`remediation-state.md`/`code-quality-improvements.md` do not exist in `lat.md/` (shared drift); intent reconstructed from the remaining top-level lat files (esp. `crops.md`, `crop-operations.md`, `scheduler.md`, `nutrient-herd-detail.md`, `machinery-labor.md`, `weather.md`, `land-water.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`) + README/CHANGELOG.

## Symbol reality check (prompt §4)

All verified present with live callers: `createWorkOrder/advanceWorkOrder/completeWorkOrder/isOrderCoverageComplete` (`engine/scheduler/work-orders.ts`), `runScheduler` (`scheduler/index.ts:678`) + `createSchedulerSystem` (`:2018`), `maybeActivateCropWorkOrder` (`registry-work-orders.ts:2520`) + `bindRunnableCropWorkOrder` (`registry-work-order-zones.ts:269`), `fieldWorkToolEntries`, `createPlantingWorkOrder`, `createHarvestWorkOrder`, `schedulerToolEntries`, `exportToolSchemas`, `fallbackArgKeysFor` (`input-schema-fallbacks.ts:966`), `applyCropWorkOrderCompletion` (`crop-completion.ts:1617`), `applyFieldOperationCompletion` (caller `scheduler/index.ts:2344`), `harvestToInventory` (`harvest.ts:811`), `estimateFieldHarvestMoisturePct` (`harvest-moisture.ts`), `estimateDrying` (`drying.ts:144`), `storageCapacityAvailable` (`storage-logistics.ts:754`), `sellSpotToolEntries`, `cropSaleRedirectFor`, `scheduleHaulBooking` (**helper only, no registry entry** — verified by grep; live paths are `haul_load`/`schedule_delivery`/`sell_spot scheduleHaul`), `rankHaulDestinations`, `buildSettlementTicket`, `settledLotPriceCents`, `resolveRunConfig`/`runTick`/`assertStateInvariants`/`buildObservation`/`postLedgerEntry`/`scoreFarmRun`, `MAX_DRYING_AIR_TEMP_C` (`drying.ts:1467`, live in storage/observability), `publishedTestWeightBandForCrop` (`crop-quality.ts:2612`, callers `:2657,2678`).

## Historical IDs re-verified

| ID | Status |
|---|---|
| CRO-01 (no crops-only margin) | **Still open** → CRO-V6-02 |
| CRO-03 (zone VRI requires realism_v1) | **Resolved by single-mode:** `resolveRunConfig` always returns `realism_v1` with `zonesEnabled:true, gridEnabled:true` (`run-config.ts:88-92,240-242`); opening fields materialise zones. VRI still requires management zones (`NO_MANAGEMENT_ZONES`, `imagery.ts:295`) with `soil_test` enabling path disclosed |
| CRO-04 (opportunity slot + proposed orders consume seed) | **Half resolved:** persona-critical slot verified (`observe.ts:106-122,649-669`); proposed orders indeed don't consume seed pre-binding — but queued→active path never consumes either → CRO-V6-01 (Critical) supersedes the original framing |

## Gate summary

Exposed ✓ (required-arg alternatives in registry; hand-written zone/combine schemas) · Reachable ✓ (bind-or-queue with hints) · Executed Partial (scheduler live; CRO-V6-01 seed hole; CRO-V6-05 settlement-failure handling) · Effective Partial (CRO-V6-03 spray overcommit) · Observable ✓ mostly (CRO-V6-04 phantom QUEUED) · Settled ✓ in source (reserved-quantity guards on sale, ticket idempotency) · Repeatable/economical Not verifiable.

## Not verified

Any dispatcher runtime success; full-season terminal reachability for a crops-only agent; realised yields/prices at any seed; the reference artifact's `harvestedCropLots:0` cause (committed-artifact only). Proposed regressions are designs, not results.
