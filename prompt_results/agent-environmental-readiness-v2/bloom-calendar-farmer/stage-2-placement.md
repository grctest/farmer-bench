# Stage 2 — Placement (bloom-calendar farmer)

**Purpose.** Does placing hives beside anthesis crops raise the nectar baseline through `manage_bees place`, `bloomBonusForField` and `near_bloom_placement_factor`?

## What works

`manageBeesPlace` and `manageBeesReposition` are routed by `manageBeesCore` (`tools/livestock/registry-livestock-bees.ts:129,135`). `apiaryPlacementFactor` (`bees.ts:160-168`) applies the catalog `near_bloom_placement_factor` (1.15 in `apiary.json:28`), with a single fallback constant. `manageApiaryUpkeep`/`planHiveMove` (`registry-apiary-upkeep.ts:96,157,324`) gate a briefed, costed move. `geographyForageFactor` and `apiaryGeographyFromLandscape` (`apiary-quality.ts:512-592`) derive siting from landscape seams rather than caller labels.

In the daily system (`bees.ts:1064-1087`), a seam-linked field yields `bloomBonusForField({cropId, hasStand, stage, cutOrdinal, clockOrdinal})`; for a stand in `flowering`/`grain_fill` of a `BLOOM_CROPS` field it returns `nectarMultiplier = 1.25`. That multiplier is combined with `apiaryBloomActive` (`1` vs `WILDFLOWER_GAP_FACTOR 0.55`) and feeds `nectarFlow` at `bees.ts:1112-1118`. `BLOOM_CROPS` (`apiary-quality.ts:728-735`) = canola, sunflower, pumpkin, potato, alfalfa, cover_mix. Alerts advertise repositioning for hazardous sites (`bees.ts:790-797`). `source-verified`; design intent in `lat.md/livestock.md#Apiary`.

## What is broken / missing

No open finding specific to placement. One reachability nuance: `BLOOM_CROPS` includes cash crops whose flowering stage qualifies, but the **mow action that would blackout those fields is unreachable** (stage 4 / F1), so an agent cannot construct a "placed beside a blooming canola then mowed it" counterfactual through the public tool. Placement itself is live and functional.

## How to fix

No placement fix required; resolve F1 (stage 4) to make the bloom→cut→blackout pairing reachable for cash-crop bloom sources.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `near_bloom` + `bloomBonusForField` reach honey gain. Works. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`, `stageForStandGdd`. Leading caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
