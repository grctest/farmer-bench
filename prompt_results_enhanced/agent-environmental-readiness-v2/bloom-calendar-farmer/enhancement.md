# Enhancement - bloom-calendar farmer

Re-derived from current source. No original report, source, test, catalog or `lat.md` file was modified. Runtime not re-probed.

## Per-claim disposition

| ID | orig severity | disposition | corrected severity | evidence (file:line) | fix assessment | improved fix (short) |
|---|---|---|---|---|---|---|
| F33-01 | Medium | Confirmed | Medium | `engine/bees.ts#apiaryBloomActive` `:678-687`; duplicate projection `engine/observe-views.ts:2820-2831`; source windows `engine/calibrated-livestock.ts:343-372` | Valid as written | Add one `dayOfYearForMonthDay` (cumulative non-leap lengths) and call it from both sites. |
| F33-02 | Medium | Confirmed | Medium | writers `engine/forage.ts:548-549`, `tools/registry/field-work.ts:1642-1643`; readers `engine/bees.ts:1178-1186`, `engine/apiary-quality.ts:860-871`, `engine/observe-views.ts:503-535` | Needs improvement | Do **not** reuse `lastForageCutDay`: it is also the once-per-year pasture-cut guard (`field-work.ts:1588`, `forage.ts:452`) and the normal-harvest block (`registry-work-order-harvest.ts:247-259`). Add a dedicated `lastNectarRemovalDay/YearIndex` stamped by harvest/mow of a flowering stand. |
| F33-03 | Low | Confirmed | Low | `tools/livestock/registry-livestock-bees-actions.ts:177-187`; `engine/bees.ts#apiaryPlacementFactor` `:170-178` | Valid as written | Use `bloomBonusForField({...}).blooming` (already stage-gated) for `bloomField`, not crop identity. |
| F33-04 | Low | Confirmed | Low | `engine/bees.ts:1165-1191` | Needs improvement | Apply the calendar gap factor **and** set `blooming` from the calendar for no-seam colonies; the original fix only changes `bloomMultiplier` and would leave `forageIndex` blooming during the whole nectar season. |
| F33-05 | Low | Confirmed | Low | `engine/apiary-quality.ts#BLOOM_CROPS` `:824-831` | Needs improvement | Prefer a catalog `nectar_value` field over a hardcoded list; a static list will drift again. Adding soybean also changes placement `bloomField`, so gate it by stage and verify its nectar value. |
| NEW-BC-01 | - | New | Low | `engine/observe-views.ts:2820-2831` vs `engine/calibrated-livestock.ts:343-372` | - | Include `forage` (and the window id) in the `bloomCalendar` projection. |
| NEW-BC-02 | - | New | Low | `catalog/data/apiary/apiary.json:14-15` (season 60-240); `engine/bees.ts:998-1000` (flow gate), `:1189` (gap factor), `:678-687` (calendar) | - | Validate/clip the bloom calendar inside the nectar season at catalog load, or derive the gap factor from the intersection. The goldenrod window (235/237-285/288) is mostly outside the season ending day 240. |

## Stage-level claims re-checked

| Claim | Disposition | Evidence |
|---|---|---|
| `APIARY_BLOOM_CALENDAR` is loaded and consulted nightly | Confirmed | `calibrated-livestock.ts:343-372`; `bees.ts:1189`, `:1407`, `:846`; contracts `registry-apiary-contracts.ts:213` |
| `bloomBonusForField` reaches the daily honey-gain path | Confirmed | `bees.ts:1168-1222`; observation `observe-views.ts:513` |
| `apiaryBloomActive` is consulted in the flow path | Confirmed | `bees.ts:1187-1189` |
| `FORAGE_CUT_NECTAR_WINDOW_DAYS` = 45 bounds the blackout | Confirmed | `apiary-quality.ts:842`, `:860-871` |
| Nectar season fields are live | Confirmed | `apiary.json:14-16`; `bees.ts:975-1000`, `:1217`; sales `registry-livestock-sales.ts:495-520`; contracts `registry-apiary-contracts.ts:146-147` |
| Harvest capacity/grade/labour are engine-owned | Confirmed | `registry-apiary-harvest.ts:160-274`; `apiary-quality.ts:128-180`, `:208-240`, `:339-391`, `:913-945` |
| `WILDFLOWER_GAP_FACTOR` is applied to seamed hives | Confirmed | `bees.ts:67`, `:1187-1189` |
| Calendar projection omits the forage label (stage-1 gap) | Confirmed | `observe-views.ts:2820-2831` maps only startDay/endDay/active; source has `forage` (`calibrated-livestock.ts:343-372`). Promoted to NEW-BC-01. |

## What changed and why

- All five original findings reproduce. Two fix plans were materially unsafe:
  - F33-02's "stamp `lastForageCutYearIndex`/`lastForageCutDay` from the harvest handler" would make the next normal harvest refuse (`registry-work-order-harvest.ts:247-259`) and would block a same-year pasture cut (`field-work.ts:1588`, `forage.ts:452`). The dedicated-field alternative in the original text is the correct one.
  - F33-04's fix omits `blooming`, which is the value fed to `forageIndex`; only changing the multiplier would leave the forage index optimistic.
- New: the calendar projection hides the forage identity (NEW-BC-01), and the bloom calendar and nectar season are independent authorities that disagree for the goldenrod window (NEW-BC-02). Both are Low but directly affect an agent's ability to time harvest.

## Cross-report notes

- Root causes: **RC1** (observation without enablement), **RC2** (bloom/quality not carried to settlement), **RC5** (two authorities for one value).
- Shares the calendar-vs-field bloom split with `bee-foraging-weather-farmer` (NEW-BF-01 / F33-04): fix the authority once. Shares the `lastForageCutDay` field with forage/mowing reports; any new `lastNectarRemovalDay` must be added to the field-state invariant and the observation projection in the same change.
