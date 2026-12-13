# Stage 3 - Reproduction

Question: do breeding, calving, pregnancy checks, dystocia and colostrum resolve through real Night callers with catalog gestation and no caller-forged skill?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Breed / parturition / calving | `manage_livestock` | `breed`, `parturition`, `pregnancy_check`, `assist_birth`, `colostrum` | `src/farmbench/tools/livestock/registry-livestock.ts:3560-3600`; `registry-livestock-husbandry.ts:1500-1580` |
| Colostrum | `give_colostrum` | species window gate | `src/farmbench/tools/registry/foundation.ts:181`; `src/farmbench/engine/livestock-nutrition.ts` |
| Sync/embryo | `schedule_sync_protocol`, `transfer_embryo` | advanced reproduction | `src/farmbench/tools/registry/advanced-reproduction.ts:21-90` |
| Gestation advance | engine | `advanceGestation` from `BREEDING_WINDOWS[species].gestationDays` | `src/farmbench/engine/livestock-breeding.ts:69-87`, `:45-51` |
| Herd calving | Night | `advanceHerdGestation` | `src/farmbench/engine/livestock-breeding.ts:241-350` |
| Reproduction Night | labor system | `advanceReproductionNight` | `src/farmbench/engine/labor-system.ts:545` |
| Gestation loss | seed draw | `gestationLossProbability` | `src/farmbench/engine/livestock-breeding.ts:296-310`, `:366-388` |
| Heat conception penalty | THI | `thiConceptionPenalty` | `src/farmbench/engine/livestock-breeding.ts:353-364`, `:379` |
| Breeding window | cow | 450 days, BCS 2.5, 283-day gestation | `src/farmbench/engine/livestock-breeding.ts:45-51`, `:76-90` |
| Dystocia/neonatal | calving path | assist_birth / colostrum | `registry-livestock-husbandry.ts:1500-1580`; `lat.md/livestock-systems.md` |

## What works

- Gestation is catalog-owned (`BREEDING_WINDOWS.cow.gestationDays = 283`); a caller cannot supply gestation days.
- Calving resolves at the Night tick through `advanceHerdGestation`, with seeded gestation loss, litter accumulation and colostrum banking; the same `advanceGestation` is the due-date authority for the calving tool.
- Conception is penalized by heat (THI from temperature/humidity) and gestation loss is a seeded probability, not a caller flag.
- Sync protocols and embryo transfer are exposed as their own tools with a status readout.

## What is broken or missing

- **Breeding readiness is permissive when age is unknown** (`daysSinceBirth ?? minAgeDays`, `registry-livestock-husbandry.ts:323`), so a dairy herd with no age stamp always passes the age gate; only BCS/status gate matters.
- **No caller-forged gestation was found**, but the pregnancy-check outcome and the exact colostrum window were not traced line by line; they are registered.
- **The gestation Night is not the only writer**: the calving tool also calls `advanceGestation`, so the two paths share the authority but could double-advance if both run in one day (not verified without a probe).
- **The reproduction status tool is registered but its fields were not audited.**

## Verdict for this stage

Partially functional: gestation, calving, loss and heat penalty are real and catalog-driven; age readiness and the double-advance question remain open.

## Fixes

1. Require an age stamp (or a documented mature default) rather than silently passing the age gate.
2. Make the calving tool idempotent against the Night advance (one due-date authority, no double increment).

## Regression scenarios

- Positive: a bred cow calves on the 283rd day, adds a calf, resets to lactating and banks colostrum.
- Negative: a caller-supplied gestation length or skill value is ignored; a calf without colostrum in the window is recorded as missed.
