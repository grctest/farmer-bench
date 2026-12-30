# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree with
static anchors plus fixed-seed runtime probes. No live model provider was
invoked and no full 1,460-tick dispatcher season was run.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn` | yes | yes | yes | line ~1285 |
| `src/farmbench/engine/livestock-ration.ts#assessBrooder` | yes | yes | yes | line 650 |
| `src/farmbench/engine/livestock-ration.ts#assessCreepZone` | yes | yes | yes | line 688 |
| `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` | yes | yes | yes | line 170 |
| `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` | yes | yes | yes | line 18 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | line 5509 |
| `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | yes | yes | 256 |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | yes | yes | 2 |
| `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` | yes | yes | yes | 50 |

## Relevant source files read

- `src/farmbench/engine/livestock-ration.ts`
- `src/farmbench/engine/livestock-husbandry.ts`
- `src/farmbench/engine/livestock-tick.ts`
- `src/farmbench/engine/livestock-tick-helpers.ts`
- `src/farmbench/engine/livestock-detail-tick.ts`
- `src/farmbench/engine/livestock-cohorts.ts`
- `src/farmbench/engine/livestock-depth.ts`
- `src/farmbench/engine/livestock-welfare.ts`
- `src/farmbench/engine/livestock.ts`
- `src/farmbench/engine/poultry.ts`
- `src/farmbench/engine/species-husbandry.ts`
- `src/farmbench/engine/care.ts`
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
- `src/farmbench/tools/livestock/registry-livestock-followups.ts`
- `src/farmbench/tools/registry/foundation.ts`
- `src/farmbench/tools/registry/animal-care.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Runtime probes (fixed seeds, public tool surface / exported engine functions)

| Probe | Seed | Result |
|---|---|---|
| `assessColdWetNewborn` open/wet −2 C 8 mm newborn | n/a | `COLD_WET_RISK`, health 1.4, loss share 0.21 |
| `assessColdWetNewborn` barn/dry same weather | n/a | `SHELTER_OK`, all 0 |
| `assessBrooder(28, 1)` | n/a | `BROODER_COLD` (target 33 C) |
| `assessCreepZone(false, 10)` | n/a | `CREEP_CHILLED`, 3 head |
| `herdDiscipline` open sheep day 1, 2-day-old newborn | 1 | `headLost 1`, health 0.42, gain/yield 0.948 |
| layer 500 birds, `brooderTempC` 22 vs 34, full tick | 1 | head 499 vs 499, health 96.58 vs 99.58 |
| swine creep false vs true, day 2, full tick | 1 | head 6 vs 9, health 98.58 vs 99.58 |
| swine creep false, day offsets 1/3/6 vs 8/12 | 1 | 3-head loss and notice through day 6; 0/no notice at 8 and 12 |
| `buy_livestock`, `manage_livestock action=shelter`, `action=microclimate`, `husbandry_task task=bedding` | 1 | all `OK`; fees 60,000c / 3,000c / 2,000c / 0c; state mutated |
| `manage_livestock action=microclimate brooderTempC` then `get_observation` | 1 | `brooder` absent until `register_species_detail` + `check_brooder` |
| `get_herd_status` mature layer (126 d, newborn 0) | 1 | `newborn.coldWetRisk: true` |
| bedding age 3 days | 1 | herd `beddingDry: true`, `newbornCare.beddingDry: false` |
| bedding year boundary (day 360 y0 → day 5 y1) | 1 | view `beddingDry: true`, `beddingStale: false` (10 days stale) |
| 365-day `dailyWeather` sweep | 1 | 220 cold (<10 C), 133 wet, 44 cold+wet days |
| 359 lambing days × 7-day `herdDiscipline` replay | 1 | open/wet mean 0.646 head lost/lambing (max 4); barn 0 |
| `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts -t farrowing` | n/a | 1 pass |
| `bun test tests/unit/engine/w6-livestock-environment.test.ts` | n/a | 11 pass |

## Implementation verification (2026-12-30)

All nine findings were implemented; the targeted checks below were run against
the updated tree.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/cold-wet-newborn-fixes.test.ts` | **10 pass, 0 fail** |
| `bun test tests/unit/engine/w6-livestock-environment.test.ts` | **11 pass, 0 fail** |
| `bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts -t farrowing` | **1 pass, 0 fail** |
| `bun test tests/unit/engine/livestock-husbandry-rewards.test.ts -t "bedding dry window"` | **1 pass, 0 fail** |
| `bun test tests/unit/engine/livestock-cohorts.test.ts` | **16 pass, 0 fail** |
| `bun test tests/unit/engine/poultry.test.ts` | **14 pass, 0 fail** |
| `bun test tests/unit/engine/species-husbandry.test.ts` | **7 pass, 0 fail** |
| `bun test tests/unit/engine/enh-slice-01.test.ts` | **10 pass, 0 fail** |
| `bun test tests/unit/physiology-tails.test.ts -t "bedding dry window"` | **1 pass, 0 fail** |
| `bunx biome check` (14 touched files) | 0 errors (pre-existing warnings only) |

Behaviors verified by the new regression suite
(`tests/unit/engine/cold-wet-newborn-fixes.test.ts`):

- creep/brooder windows stay live through the persisted newborn age (day 8 and
  day 21), and a night tick carries an 8-day litter into `herdDiscipline`;
- brooder head loss lands on a tracked 500-chick cohort;
- year-boundary bedding reads `beddingDry:false` / `beddingStale:true`;
- mature herds do not publish `newbornColdWetRisk`;
- wind tightens the cold-wet exposure band;
- `get_herd_status` publishes `creepZoneWarmed`/`creepAdequate` and scopes the
  risk flag;
- the `brooder` observation follows the microclimate tool's top-level write;
- `newbornAgeDaysFor` derives age from birth and poultry placement stamps;
- `placeChicks` persists `newbornHead` for the placed cohort.

`enh-herd-detail-view.test.ts` has an unrelated pre-existing failure in the
sheep wool-clip projection test; it was not touched by this work.
`enh-slice-01.test.ts` (brooder accounting) passes.

## Summary

- Prompt-cited assessment symbols exist and are canonical.
- The assessments are wired into the live Night tick and real head/value loss.
- F-01 (bedding windows + New Year) and F-02 (inert creep after day 7) are fixed
  and verified; F-03..F-09 are also implemented and verified.
- Full 1,460-tick dispatcher replay and live-model provider run: not performed.
