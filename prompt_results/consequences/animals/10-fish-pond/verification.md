# Verification - fish pond

Runtime: **not re-probed**. No dispatcher probe, test, lint, typecheck, `lat check`
or provider was run. All checks are source-derived or committed-artifact.

## Run identity

Seed `1` (repeats `2`, `3` specified), ruleset `standard`, observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance
`pragmatist`, horizon 365 days (730 for carry-over). No seeded draws were executed.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | `fish` is not an animal id | rejected by `ANIMAL_IDS`/`ClosedAnimalIdSchema` | `catalog/schemas.ts`; `animal-enterprises.ts` has no fish species |
| 2 | Overstock refused | `fingerlings > floor(acres*500)` -> `FINGERLING_CAP_EXCEEDED` | `stockFishPond` :1225-1232 |
| 3 | Out-of-season refused | `pondActionInSeason` | :433-443 |
| 4 | Harvest needs an active matching order | `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` | :1306-1324 |
| 5 | Mortality is integer and bounded | `deaths = fingerlings - survivingCount`, survival floor 40 | :904-918 |
| 6 | Oxygen alert threshold | `< 60` raises `POND_OXYGEN_ALERT` | :127, :1037-1042 |
| 7 | Disease alert threshold | `>= 50` raises `POND_DISEASE_ALERT` | :129, :1043-1048 |
| 8 | Aeration is bounded and once per day | `+30`, `ALREADY_AERATED` | :557-593 |
| 9 | Treatment is bounded and once per day | `-50` disease, `+5` health, `ALREADY_TREATED` | :619-656 |
| 10 | Repair priced per point | 400c x restored points | :716, :125 |
| 11 | Grade thresholds | A >= 85, B >= 70, else C | :142-145, :366-372 |
| 12 | Lien guard runs before sale | `fishLienSaleGuard` at the tool | `crop-animal-expansion.ts` :659-699 |
| 13 | Structure wear per stocked Night | `min(10, 2 + healthWear + shortageWear)` | :987-1005 |
| 14 | Status water is a constant | `waterLPerAcreToday = POND_WATER_L_PER_ACRE_DAY` | :409-410 |

## Replay and year-boundary assertions

- Mortality disposal posts once per Night over integer deaths; a re-run recomputes
  from persisted pond state rather than a delta log, so it cannot double-charge a
  settled death set (no death-id ledger exists - a residual replay risk, noted).
- Care/aerate/treat are once per pond-day by persisted stamps.
- Year rollover preserves `installedYearIndex`, structure condition, `residueLb`,
  lot grade and pond ids; no reset branch exists in `advanceAquacultureNight`.
- A pond stocked in an earlier year can finish early next season; a fresh cycle
  must pass the season gate (weakened by F6).

## Explicit non-reprobed statements

- 365/730-day pond survival, growth and grade outcomes are source-derived only.
- The provisional fish price (`FISH_PROVISIONAL_PRICE`, 500c/lb) is not a verified
  economic result.
- No drought/weather seed was drawn; `pondDroughtSeverity` was read, not executed.
