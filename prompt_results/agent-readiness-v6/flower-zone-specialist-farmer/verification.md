# Verification — flower-zone specialist audit (current-source re-run, 2026-11-28)

Audit control: seed **1** (recorded, not executed); ruleset `standard` (zones gated behind `realism_v1`); opening scenario `standard`; horizon 365 days / 1460 ticks.

## Done

Designated `lat.md/*.md` + root docs read (**source-verified** / **committed-artifact**). Source symbol searches for prompt section-4 symbols: `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `validateToolArgs`, `normalizeToolArgKeys`, `bindRunnableCropWorkOrder`, `invokeTool`, `createFieldZones`, `FIELD_ZONES_MIN/MAX`, `ZONE_ACRES_TOLERANCE`, `zoneAcresTotal`, `fieldZonesYieldFactor`, `assertFieldZones`, `plantZone`, `validateZonePlant`, `harvestZone`, `fieldRollupCropId`, `parseZoneScope`, `planPlantFanout`, `planHarvestFanout`, `mixedFieldNotice`, `withStandTelemetry`, `dailyQualityProduct`, `lotQuantityKg`, `rawLotQuantityKg`, `consumeInventoryQuantity`, `isRootWeightUnit`, `processHarvestLot`, `gradedLotSaleGate`, `settledLotPriceCents`, `marketsToolEntries`, `marketChannelsToolEntries`, `buildZoneAlerts`, `buildObservation`, `scoreFarmRun`, `detailedNavSync`, `assertStateInvariants` — all **source-verified**. `readme.md:14` ruleset gating confirmed.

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
| ZO-04 zones `realism_v1`-gated | still open | source-verified |
| ZO-05 no flower zone alerts/cut count | still open | source-verified |
| ZO-06 no cull outlet (new) | open | source-verified |

`lat check` not run: no `lat.md/` changes made by this audit.
