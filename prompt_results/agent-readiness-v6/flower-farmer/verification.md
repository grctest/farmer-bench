# Verification — cut-flower farmer audit (current-source re-run, 2026-11-29)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## What was done

- Direct reads of the prompt, non-test `lat.md/*.md` (incl. `flowers.md`, `crops.md`, `crop-operations.md`, `catalog-domains.md`, `enterprise-economics.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `machinery-labor.md`, `weather.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `scheduler.md`, `invariants.md`, `scoring.md`, `state-seams.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md` and `CHANGELOG.md` — **source-verified / committed-artifact**.
- Direct source reads/symbol searches for every prompt section-4 symbol: `TOOL_REGISTRY`, `TOOL_ARG_KEYS_BY_NAME`, `invokeTool`, `CROP_IDS`/`FLOWER_CROP_IDS`, `varietiesForCrop`, `seedRateSeedsPerAcre`, `TRANSPLANT_CROPS`, `createPlantingWorkOrder`, `applyCropWorkOrderCompletion`, `createCropStand`, `stageForGdd`, `FLOWERING_GDD_FRACTION`, `floweringHeatGroup`, `FLOWERING_HEAT_RULES`, `yieldPotential`, `harvestedYield`, `runScheduler`, `createLaborSystem`, `buildPostharvestLine`, `processHarvestLot`, `advancePostharvestNight`, `POSTHARVEST_GRAED_SHELF_LIFE_DAYS`, `gradedLotSaleGate`, `consumeInventoryQuantity`, `marketsToolEntries`, `marketChannelsToolEntries`, `settledLotPriceCents`, `directCapacityRemaining`, `directSalePriceCents`, `buyerStandingBlock`, `traceabilityComplete`, `buildObservation`, `domainObservationAlerts`, `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync`, `assertStateInvariants`, `assertHistoryAndGradedLots` — **source-verified**.
- Catalog JSON reads (`markets/markets.json` `florist_direct`/`flower_cull`, `schemas.ts`) and `CHANGELOG.md:7` — **committed-artifact**. Prior flower folders used only as **historical** leads.

## What was NOT done

- No `bun test`, full check chain, CLI command or scripted driver run.
- No fixed-seed public-dispatcher probe (no explicit operator authorization) — runtime is **not runtime-probed**. No claim of runtime success is made.
- No live model provider invoked.
- No source, test, config, catalog, `lat.md/`, prompt, golden or reference artifact modified.

## Evidence-class legend

- **source-verified** — claim read directly from current `src/` or `lat.md/` on 2026-11-29.
- **committed-artifact** — checked-in catalog/CHANGELOG artifact (dated evidence, not proof of today's runtime behavior).
- **runtime-probed** — reserved; not used in this audit (no probe authorized).
- **historical** — prior audit/report content, used only as a lead.

## Finding-status changes versus the prior (2026-11-28) re-run

| Prior finding | Status now | Evidence |
|---|---|---|
| FF-03 no `flower_cull` channel | **FIXED — removed** | source-verified / committed-artifact (`markets.json:108-122`) |
| FF-04 no cooler/holding invariant | **FIXED — removed** | source-verified (`infrastructure-assets.ts:305,379`; `storage.ts:1073`) |
| AUD-03 sell_direct ignores standing | still fixed | source-verified (`market-channels.ts:359-370`) |
| HI-04 flowers absent from TRANSPLANT_CROPS | still fixed | source-verified (`transplants.ts`) |
| Prompt premise "no flower enterprise" | superseded | source-verified / committed-artifact |
| AUD-02 floweringHeatGroup no flower branch | still open | source-verified (`crop-zones.ts:1343-1377`) |
| FF-05 no flower NAV bucket | still open | source-verified (`scoring.ts:1490`) |

`lat check` was not run because this audit made no `lat.md/` changes; no files outside the eight assigned `prompt_results/agent-readiness-v6/` folders were modified.

## Renewal verification

Renewed 2026-11-30 by direct source reads only. No runtime provider, fixed-seed dispatcher probe, `bun test`, or full suite was run. Exact reads used: symbol-name greps across `src/farmbench/**/*.ts` for `FLOWER_CROP_IDS`, `applyFlowerHarvestCompletion`, `flowerCoolingGate`, `buyerStandingBlock`, `flower_cull`, `harvestGradeForCrop`; targeted file reads of the handler/engine sites named in [findings-and-fixes.md](findings-and-fixes.md); registry provider-visibility via `src/farmbench/tools/registry.ts#TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; read `lat.md/remediation-state.md`, root `README.md` and `CHANGELOG.md` as committed-artifact context. All renewed status claims are source-verified; runtime behavior is not re-probed.
