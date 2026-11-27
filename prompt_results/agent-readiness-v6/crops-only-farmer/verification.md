# Verification — crops-only farmer

## Probes executed

None. No fixed-seed dispatcher probe, `bun test`, full check chain or live model provider was run (no explicit operator authorization). Runtime behavior is **not re-probed**. The 1460-ticks-per-year statement is **source-verified arithmetic** from `engine/clock.ts#PHASE_WINDOWS`, not a runtime observation.

## Evidence classes

| Label | Use in this pack |
|---|---|
| source-verified | Current `src/` symbols and readable non-test `lat.md/` docs |
| committed-artifact | Published reference (`README.md:3–5`, `docs/reference/scripted-year-baseline.json`) |
| runtime-probed | Nothing |
| historical | Prior audit claims used only as leads; re-checked against source |

## Symbol checks (source-verified present)

`createWorkOrder` (`engine/scheduler/work-orders.ts:479`), `advanceWorkOrder` (`:933`), `completeWorkOrder` (`:1201`), `isOrderCoverageComplete` (`:1086`), `runScheduler` (`engine/scheduler/index.ts:599`), `maybeActivateCropWorkOrder` (`tools/registry-work-orders.ts:2066`), `fieldWorkToolEntries` (`tools/registry/field-work.ts`), `createPlantingWorkOrder` (`tools/registry-work-order-planting.ts:494`), `createHarvestWorkOrder` (`tools/registry-work-order-harvest.ts:93`), `schedulerToolEntries` (`tools/registry/scheduler.ts`), `exportToolSchemas` (`tools/registry.ts:802`), `fallbackArgKeysFor` (`tools/input-schema-fallbacks.ts:881`), `applyCropWorkOrderCompletion` (`engine/crop-completion.ts:2633`), `applyFieldOperationCompletion` (`engine/crop-operations.ts:1203`), `harvestToInventory` (`engine/harvest.ts:547`), `estimateFieldHarvestMoisturePct` (`engine/harvest-moisture.ts:30`), `estimateDrying` (`engine/drying.ts:132`), `storageCapacityAvailable` (`engine/storage-logistics.ts:371`), `sellSpotToolEntries` (`tools/registry/markets-tool-sell-spot.ts`), `cropSaleRedirectFor` (`tools/registry/market-sale-redirect.ts:22`), `scheduleHaulBooking` (`tools/registry/logistics.ts:598` — helper, no registration), `rankHaulDestinations` (`:435`), `buildSettlementTicket` (`engine/elevator.ts:871`), `settledLotPriceCents` (`engine/market-sale-paths.ts:205`), `resolveRunConfig` (`engine/run-config.ts:247`), `runTick` (`engine/tick.ts:80`), `assertStateInvariants` (`engine/state/invariants.ts:104`), `buildObservation` (`engine/observe.ts:2280`), `postLedgerEntry` (`engine/ledger.ts:141`), `scoreFarmRun` (`engine/scoring.ts:968`).

Live callers confirmed: `applyCropWorkOrderCompletion` from `runScheduler` (`scheduler/index.ts:2228`); `settledLotPriceCents` from spot/elevator/specialty/logistics handlers; `autoResumeDecision` from `runScheduler` (`scheduler/index.ts:1445,1526`) and scheduler tools; `consumeSeedInventoryForPlantOrder` only behind `isBoundWorkOrder` in `registry-work-order-planting.ts`.

Stale claim checked: `lat.md/agent-readiness.md#Strictly crops-only farmer` says a proposed planting order still consumes seed. Current source (`registry-work-order-planting.ts:89–96,1258`) gates consumption on `active`/`reserved` status, so the claim is stale and is **not** reported as a current finding.

## Filesystem limitation

`lat.md/navigation.md` returned `Input/output error` and was not used. A stable research mirror of `src/farmbench` was used for reads; heavily cited originals matched workspace sizes. Citations use workspace paths.

## Design-doc coverage

Read every readable non-test Markdown file directly under `lat.md/`, with focus on `crops.md`, `crop-operations.md`, `scheduler.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` (unreadable), `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `v6-remediation.md`, plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, tests and cache were excluded.

## Non-modification

No source, test, catalog, configuration, golden/reference or `lat.md/` file was modified. Deliverables exist only in `prompt_results/agent-readiness-v6/crops-only-farmer/`.
