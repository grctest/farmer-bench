# Verification — high-input premium flower farmer audit (current-source re-run, 2026-11-28)

Audit control: seed **1** (recorded, not executed); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks.

## Done

Direct reads of designated `lat.md/*.md` and root `README.md`/`CHANGELOG.md` (**source-verified** / **committed-artifact**); source symbol searches for all prompt section-4 symbols: `TOOL_REGISTRY`, `TRANSPLANT_CROPS`, `useTransplantBatch`, `buildProtectedStructure`, `advanceProtectedNight`, `protectedYieldFactor`, `frostBufferC`, `enableGreenhouseClimate`, `advanceGreenhouseNight`, `greenhouseDiseaseFactor`, `maybeActivateCropWorkOrder`, `runScheduler`, `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`, `POLLINATION_EFFECT_SENSITIVITY`, `buildPostharvestLine`, `processHarvestLot`, `marketChannelsToolEntries`, `specialtyMarketToolEntries`, `settledLotPriceCents`, `settleDueCollections`, `buyerStandingBlock`, `scoreFarmRun`, `detailedNavSync`, `assertGreenhouseState`, `assertHistoryAndGradedLots` — all **source-verified**. Catalog reads for market channels and flower crops — **committed-artifact**.

## Not done

No `bun test`, check chain, CLI/scripted driver, fixed-seed probe (no authorization), or live provider. Runtime claims **not runtime-probed**; no runtime success asserted. No files outside the eight assigned folders modified.

## Evidence-class legend

**source-verified** = current `src/`/`lat.md/` read on 2026-11-28; **committed-artifact** = checked-in catalog/CHANGELOG; **runtime-probed** = unused; **historical** = prior report used as a lead only.

## Finding-status changes versus prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| HI-04 flowers absent from `TRANSPLANT_CROPS` | **FIXED** — both flower ids present | source-verified |
| AUD-03 sell_direct ignores standing block | **FIXED** — `buyerStandingBlock` at `market-channels.ts:359` | source-verified |
| Prompt premise "no flower enterprise" | **superseded** | source-verified / committed-artifact |
| AUD-02 flowering heat no flower branch | still open | source-verified |
| HI-05 no flower pollination contract | still open | source-verified |
| HI-06 no cull outlet (new) | open | source-verified |

`lat check` not run: no `lat.md/` changes made by this audit.
