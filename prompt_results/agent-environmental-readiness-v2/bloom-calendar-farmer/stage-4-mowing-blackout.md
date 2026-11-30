# Stage 4 — Mowing blackout (bloom-calendar farmer)

**Purpose.** Does mowing a field in bloom actually blackout nectar and reduce honey gain, or is it cosmetic?

## What works

The blackout mechanic is real and shared: `bloomBonusForField` (`apiary-quality.ts:754-798`) checks `clockOrdinal - cutOrdinal <= FORAGE_CUT_NECTAR_WINDOW_DAYS` and, when inside the window, overrides the bloom bonus with `FORAGE_DEARTH_FLOOR = 0.3` and `blooming: false`. `createApiarySystem` supplies `cutOrdinal` from `field.lastForageCutYearIndex * 365 + field.lastForageCutDay` and `clockOrdinal` from the current day (`bees.ts:1074-1082`), so the override reaches `bloomMultiplier` and then `nectarFlow` (`bees.ts:1083-1085,1112-1118`). A sustained dearth also debits colony health after `FORAGE_DEARTH_GRACE_TICKS` (`bees.ts:1088-1094,1131-1141`; `apiary-gates.ts:25-28`). `source-verified`; design intent in `lat.md/land-water.md#Crop history and rotation` and `lat.md/livestock.md#Apiary`.

## What is broken / missing

**OPEN F1 (MEDIUM) — mowing a blooming cash crop is unreachable.** The blackout stamp `lastForageCutDay` is written by only two paths: `manage_field action=cut` (`tools/registry/field-work.ts:1240-1302`), which requires `pastureAcres > 0` and `standingKgHa * pastureAcres * 0.8 >= 100`; and `cutForageField` (`engine/forage.ts:318-374`), which requires `standCanBeCut` (bare/alfalfa/cover_mix/clover/vetch/cereal_rye or any mature stand, `forage.ts:90-104`). A blooming canola/sunflower/pumpkin/potato stand (all `BLOOM_CROPS` ids) is neither a forage crop nor mature, and `terminate_crop`/`mulch` work orders do not write the stamp (`field-work.ts:376-387`; grep confirms only the two writers). Therefore the nectar-blackout consequence cannot be triggered on the cash-crop bloom sources the persona is told to avoid mowing. `source-verified`.

**OPEN F2 (MEDIUM)** — the blackout window is not published in the observation (stage 1).

## How to fix

Add `manage_field action=mow_bloom` that stamps `lastForageCutYearIndex`/`lastForageCutDay` for any field with a standing `BLOOM_CROPS` crop (and posts the nectar consequence notice), or have `terminate`/`mulch` work-order completion write the stamp. Pair with the F2 observation field so the agent can see the cut and its expiry day.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Blackout mechanic live, but not reachable for a blooming cash crop. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`, `stageForStandGdd`. Leading caveat: [Medium] mowing a blooming cash crop cannot stamp the nectar blackout and the calendar uses flat 30-day months.
