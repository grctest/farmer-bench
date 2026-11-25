# Step 1 — Find meaningful literals

Read-only inventory of numeric/string literals that carry meaning (thresholds,
tolerances, windows, units, result-code strings) in `src/farmbench/**`.
Every cited line was opened in source or matched with a targeted `grep`;
nothing was changed.

## Inventory (current tree)

| Literal / rule | Sites verified | Meaning / owner candidates |
|---|---|---|
| `365` (frozen crop-year days) | `core/calendar.ts:12` (definition); re-inlined at `engine/compliance.ts:190,213,258,662,663`; `engine/agronomy.ts:194,342,347,377,382,386,469,470,477,494,497,499,504,679,786,1042,1088`; `engine/workforce.ts:284,291,337,341`; `engine/bees.ts:716,833,930`; `engine/events.ts:260,575`; `engine/input-market.ts:910,914,952`; `tools/registry-work-order-planting.ts:276,360,602`; `runner/scenario-library.ts:76..252` (19 sites); plus ≥60 other files | Frozen horizon; owner `core/calendar.ts#DAYS_PER_CROP_YEAR` |
| `1460` (frozen ticks/year) | `catalog/schemas.ts:550`; `runner/dispatcher-scripted.ts:46`; `engine/livestock-cohorts.ts:121`; definition `core/calendar.ts:30` | Frozen horizon in ticks; owner `TICKS_PER_CROP_YEAR` |
| `4` (phases/day, day→tick) | `engine/events.ts:335`; `engine/bees.ts:716,831,1050,1057`; `engine/crop-zones.ts:1376`; `engine/livestock-cohorts.ts:121`; definition `core/calendar.ts:21` | Frozen phase count; owner `PHASES_PER_DAY` |
| `yearIndex*365+day` / `+day-1` | `engine/water-rights.ts:570-572`; `engine/workforce.ts:284,337`; `engine/farm-plan.ts:180`; `engine/livestock-husbandry.ts:101,964,968,1163,1277`; `engine/info-state.ts:200,209,218,228`; `engine/finance/obligations-night.ts:60,73,246,247`; `engine/compliance.ts:662-663`; `engine/herd-work.ts:131-132` | Two distinct absolute-day coordinates; canonical zero-based helper `core/calendar.ts#absoluteRunDay` |
| Axial tilt / equinox / hours / week / clamps | `core/calendar.ts:51,56,61,66,71-72` | Now named; frozen astronomy (verified fixed) |
| Convective extent / solar floor / cloud factor | `engine/weather.ts:277,299,301,307` | Now named; frozen comparability values (verified fixed) |
| Mite gates `0.25 / 0.5 / 0.7 / 0.4 / 50`, health deltas `-5/+1` | `engine/bees.ts:202,302-304,628,637,642`; `engine/bees-mite-constants.ts:4` | Provisional apiary gates; `0.5` now named, others inline |
| Credit cutoffs `0.65,1,0.5,0.45,1.5,0.85,0.3` | `engine/credit.ts:340-348,365-375` | Now named `CREDIT_RATING_CUTOFFS` (verified fixed) |
| Apiary thermal/drought/storage bands | `engine/apiary-quality.ts:97,104,229-239` | Provisional estimate/low — still inline |
| Sprayer hard envelope `15/120`, `0.3/1.5`, `20/400`, `2/16`, wind `40` vs soft wind `25` | `engine/application-constraints.ts:867-898` and `:904-929` | Duplicated rule, already divergent on wind |
| `1-365` in error text | `engine/timing-curves.ts:509`; `engine/agronomy.ts:470,499`; `engine/elevator.ts:643` | Agent-visible copies of the horizon |
| Result-code strings | `core/errors.ts#ERROR_CODES`; `tools/tool-codes.ts:31` `CANONICAL_TOOL_ERROR_CODES` | Already closed/named — no extraction |

## Method and limits

- `grep -rln` for `365` in `src/farmbench` yielded 100+ matches before the
  filesystem EIO truncated traversal; a per-file tally (see
  `findings-and-fixes.md#NCE-01`) is a lower bound, not a complete count.
- `src/farmbench/engine/agronomy.ts.new` was included only to document it as a
  stray artifact (NCE-08); no proposed fix targets it beyond removal.
- Catalog JSON under `catalog/data/**` is data, not code literals; it was read
  only to confirm `estimate`/`low` provenance blocks are intact.
- No live model provider; no simulation re-run; no state change.
