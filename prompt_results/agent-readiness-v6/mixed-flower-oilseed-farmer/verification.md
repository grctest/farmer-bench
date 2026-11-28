# Verification — mixed flower + oilseed farmer audit (current-source re-run, 2026-11-28)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## Done

Designated `lat.md/*.md` + root docs read (**source-verified** / **committed-artifact**). Source symbol searches for prompt section-4 symbols: `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `TOOL_ARG_KEYS_BY_NAME`, `invokeTool`, `CROP_IDS`, `varietiesForCrop`, `rankVarieties`, `seedRateSeedsPerAcre`, `floweringHeatYieldFactor`, `recordCropPlan`, `withFieldHistory`, `rotationAcceptance`, `yearsSinceHistoryCrop`, `rotationDiversityIndex`, `createLaborSystem`, `dailyLaborCycle`, `runScheduler`, `applyCropWorkOrderCompletion`, `performanceScore`, `consumeInventoryQuantity`, `isRootWeightUnit`, `rawLotQuantityKg`, `harvestedYield`, `processHarvestLot`, `marketsToolEntries`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`, `settledLotPriceCents`, `identityPreservedSettlementCents`, `cleanoutComplete`, `buyerStandingBlock`, `buildObservation`, `scoreFarmRun`, `detailedNavSync`, `assertStateInvariants` — all **source-verified**. Catalog reads (crops, varieties, markets) — **committed-artifact**.

## Not done

No `bun test`, check chain, CLI/scripted driver, fixed-seed probe (no authorization), or live provider. Runtime claims **not runtime-probed**; no runtime success asserted. No files outside the eight assigned folders modified.

## Evidence-class legend

**source-verified** = current `src/`/`lat.md/` read on 2026-11-28; **committed-artifact** = checked-in catalog/CHANGELOG; **runtime-probed** = unused; **historical** = prior report as lead only.

## Finding-status changes versus prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| AUD-03 sell_direct ignores standing block | **FIXED** — `buyerStandingBlock` at `market-channels.ts:359` | source-verified |
| Prompt premise "no flower enterprise" | **superseded** | source-verified / committed-artifact |
| AUD-02 flowering heat no flower branch | still open | source-verified |
| MX-04 no flower variety rows | still open | source-verified |
| MX-05 no flower lot-id namespace | still open | source-verified |
| MX-06 no cull outlet (new) | open | source-verified |

`lat check` not run: no `lat.md/` changes made by this audit.
