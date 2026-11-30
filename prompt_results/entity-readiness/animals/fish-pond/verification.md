# Verification — fish pond / aquaculture (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`/full check chain/live provider, no fixed-seed public-dispatcher probe.

## Evidence classes

- **source-verified** — direct read of the current symbol; basis of every current finding and resolved item.
- **committed-artifact** — dated prior audit output used for the FP-01 comparison; not proof of current behavior.
- **historical** — the prior "unconditional water adequacy" claim, which no longer reproduces.
- **runtime-probed** — none; no runtime success or profitability claimed.

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| Bounded enterprise/caps | `animal-enterprises.ts#buildFishPond/#stockFishPond/#MAX_FISH_PONDS/#MAX_FINGERLINGS_PER_ACRE` | source-verified |
| Feed/growth/mortality constants | `FISH_FEED_CENTS_PER_FINGERLING=100`, `FISH_GROWTH_DAYS=120`, `FISH_DAILY_MORTALITY_RATE=0.005` | source-verified |
| Season 60–330 | `POND_SEASON_START_DAY/#END_DAY/#AQUACULTURE_SEASON_CHAIN` | source-verified |
| Water demand + shortfall | `pondWaterDeliveredL`, `pondDroughtSeverity`, `advanceAquacultureNight` | source-verified (FP-01 resolved) |
| Harvest/work-order/grading | `createFishHarvestWorkOrder`, `harvestFishPond`, `fishGrade`, `FISH_GRADE_MULTIPLIER` | source-verified |
| 500¢/lb authoritative | `FISH_CENTS_PER_LB`, `fishProvisionalPrice`, `provisional.ts` | source-verified |
| Care labour / residue / disease | `careForFishPond`, residue seam, no pathogen tool | source-verified (FP-02/03/04) |
| Ledger/NAV/invariants | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `state/invariants.ts` | source-verified |

## Now-fixed verification

- **FP-01 resolved**: current `pondWaterDeliveredL` curtails absent water supply by live drought severity and the shortage reaches health/mortality; prior claim is historical/committed-artifact. **source-verified**, no runtime probe.
- 180¢/lb condition not triggered; current price path is 500¢/lb catalog-authoritative. **source-verified**.

## Limits

No runtime evidence; no seed-specific profitability claim; three source gaps remain current.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `animal-enterprises.ts#pondWaterDeliveredL/#pondDroughtSeverity/#careForFishPond`, `community.ts#WATER_SETBACK_MIN_DISTANCE_M`, `fishProvisionalPrice`, `createFishHarvestWorkOrder`, `buildObservation`, `runTick`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
