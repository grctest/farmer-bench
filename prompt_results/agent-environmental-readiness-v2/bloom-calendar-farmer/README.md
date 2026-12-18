# Bloom-calendar farmer - environmental readiness audit (re-audit)

Lens: wildflower nectar windows and crop bloom state drive honey flow, and
mowing a bloom crop blackouts nectar. Persona: an AI agent running one
honey-focused apiary for a fixed-seed 365-day season through the public tool
surface.

Evidence labels: **source-verified** (current source read),
**committed-artifact** (git history, committed JSON), **historical** (previous
report only), **runtime-probed**. This re-audit is static: no test, check chain
or season simulation was run, so there is **no runtime-probed evidence** and no
claim here rests on one.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-placement.md](02-placement.md) |
| 3 | [03-calendar-windows.md](03-calendar-windows.md) |
| 4 | [04-mowing-blackout.md](04-mowing-blackout.md) |
| 5 | [05-honey-flow.md](05-honey-flow.md) |
| 6 | [06-harvest-grade.md](06-harvest-grade.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The previous High - flat 30-day months with no March offset - is **fixed**:
`apiaryBloomActive` and the `bloomCalendar` projection now use
`runDayFromCalendarDate`. But the calendar is still not a nectar source: in the
colony tick it only discounts field-linked hives outside its windows, while
unlinked hives draw full flow for the whole catalog season, so an agent cannot
turn wildflower windows into honey (R-H1, High). Mowing a blooming cash crop
still cannot stamp the blackout (R-M1), the per-colony observation attributes
one field's nectar window to every hive (R-M4), and `get_apiary_quality` still
shows no nectar window or blackout (R-M2).

Counts: previous findings - 1 resolved, 1 partially resolved, 3 still present.
Open now: **1 High, 7 Medium, 10 Low**, of which 14 are new in this re-audit.

## What changed since the previous audit

- `apiaryBloomActive` now converts month/day with the shared March-origin
  calendar (`bees.ts` 674-684; uncommitted remediation).
- `bloomCalendar` rows are run-day based (`observe-views.ts` 4448-4462).
- Per-colony projection exists in `manage_bees inspect`
  (`apiaryObservationProjection`), but not in `get_apiary_quality`.
- Still unchanged: hard-coded calendar, 45-day binary blackout, forage/pasture-
  only cut stamps.

## Prompt-note verification (post-remediation claims)

- `DROUGHT_DEARTH_SEVERITY` exists (`bees.ts` 96) and is read once at 1275; it
  is a hard-coded threshold with no catalog basis (R-L9).
- `driftExposureForPlacement` exists (`apiary-quality.ts` 866-873) and is used
  by `get_apiary_quality` and the observation; it is not the drift the tick
  settles (see 02-placement).
- `stageForStandGdd` exists (`phenology.ts` 650-675) and is used by the stand
  advance at 761, but the apiary bloom checks still call `stageForGdd` (R-L8).
- The listed changed files are only partly right: the working tree modifies
  `bees.ts`, `apiary-quality.ts`, `calibrated-livestock.ts` and
  `observe-views.ts`; `field-work.ts` and `phenology.ts` have no uncommitted
  diff.
- "Bloom-derived floral purity resolved": it exists but is latched on the first
  tick (R-M5). "Blackout consequence on nectar resolved": live for
  forage/pasture cuts, not for terminated bloom crops (R-M1). "The
  counterfactual resolved": the named `bloom-calendar-farmer` lens prices corn
  yield, not honey (R-L10).


## Doc-map note

The prompt names three focus docs. `lat.md/crops.md` and `lat.md/livestock.md`
are real and were used. `lat.md/catalog-domains.md` has **no apiary, bloom or
nectar section** (49 lines: schema, registers, products, water, operations), and
`lat.md/land-water.md` does not describe mowing a standing crop. Apiary catalog
material actually lives in `lat.md/catalog-loaders.md` and `lat.md/livestock.md`;
cut/termination material lives in `lat.md/crop-operations.md` and
`lat.md/crops.md#Forage enterprise`.

## Key sources

`src/farmbench/engine/bees.ts#createApiarySystem`, `#apiaryBloomActive`,
`#apiaryAlerts`, `#apiaryPlacementFactor`;
`src/farmbench/engine/apiary-quality.ts#bloomBonusForField`, `#BLOOM_CROPS`,
`#FORAGE_CUT_NECTAR_WINDOW_DAYS`, `#apiaryObservationProjection`;
`src/farmbench/engine/calibrated-livestock.ts#APIARY_BLOOM_CALENDAR`;
`src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`;
`src/farmbench/engine/observe-views.ts#projectApiaryBlocks`,
`#fieldNectarWindow`; `src/farmbench/tools/registry/foundation.ts#apiaryQuality`;
`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`,
`#manageBeesReposition`, `#manageBeesForage`;
`src/farmbench/catalog/data/apiary/apiary.json`;
`src/farmbench/core/calendar.ts#runDayFromCalendarDate`;
`lat.md/livestock.md#Apiary`, `lat.md/crops.md#Crop development`.
