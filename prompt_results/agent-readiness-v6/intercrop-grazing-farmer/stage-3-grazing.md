# Stage 3 - Grazing

Goal: `graze_cover_crop` with field id, herd id and integer days 1-30; requires an existing ruminant herd. Trace the 21-day rest, residual/forage floor, `checkRotation`, `grazePaddock`, feed-reserve credit, manure return, labor cost and record cap without assuming scheduler capacity accounting.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Tool entry | `intercropping.ts` order 152, phase `M/A/E`, herd-gated (`tools/registry/intercropping.ts:46-85`; `LIVESTOCK_ONLY` not needed because `available` requires `state.livestock.length > 0`) | source-verified |
| Standing cover | companion not terminated or a `cover_mix` stand; else `PRECONDITION_FAILED` naming `plant_intercrop` (`engine/intercropping.ts:250-270`) | source-verified |
| Days | integer 1..30 (`:271-273`) | source-verified |
| Rest | absolute year-aware days since the last bout must reach `PADDOCK_REST_DAYS_REQUIRED` (21), else refused naming `get_intercrop_status` (`:275-291`) | source-verified |
| Herd | `UNKNOWN_HERD` (`buy_livestock`), head >= 1, ruminant species only (`:292-318`) | source-verified |
| Rotation | `src/farmbench/engine/grazing.ts#checkRotation` with the seeded day's `tMinC` (`:319-323`) | source-verified |
| Forage floor | standing biomass must exceed `MIN_COVER_FORAGE_KG_HA` (800) (`:324-336`) | source-verified |
| Consumption cap | `consumedKgHa = min(forageKgHa - 800, FORAGE_KG_PER_HEAD_DAY * head * days)` (`:337-340`) - a total-kg intake expression used as a kg/ha density (F-60-01) | source-verified |
| Paddock advance | `grazePaddock` with `dailyForageKgPerAu` derived from `consumedKgHa * areaHa / (head * auPerHead * days)` (`:356-375`) | source-verified |
| Feed credit | `addedFeedKg = consumedKgHa * areaHa` added to `feedReserveKg` and valued at 30c/kg into `feedReserveValueCents` (`:395-408`) | source-verified |
| Feed value in NAV | `src/farmbench/engine/scoring.ts:795-812` sums `feedReserveValueCents` into the inventory NAV bucket | source-verified |
| Manure return | `manureKgHa = 12 * head * days * intakeFraction` added to field N at a hardcoded 2% (`:379-392`, `:382-387`) and to `herd.manureKg` scaled by area (`:404-407`) - F-60-03 | source-verified |
| Labour cost | `max(1, round(consumedKgHa * 0.4))` posted `labor`/cash (`:341-344`, `:409-415`) | source-verified |
| Record cap | `MAX_GRAZING_RECORDS` 8 (`:337-339`, `:94`) | source-verified |
| No scheduler accounting | the mutation posts its own labour cost and creates no work order (`:409-422`) | source-verified |

## Arithmetic (source-derived)

With `head` head, `days` days and field area `areaHa` hectares:
`addedFeedKg = min(forageKgHa - 800, 25 * head * days) * areaHa`.
The intended intake is at most `25 * head * days` kg; the credit is multiplied by `areaHa` (16.19 ha for a 40-acre field). At 10 head for 2 days the cap is 500, so the credit is 8,095 kg = 242,850 cents of NAV for a 200-cent labour charge. The mint repeats on each bout (up to 8 records, 21-day rest) and again after each replant of a companion.

## Verdict

Not functional (Critical, source-verified): the grazing credit is area-scaled rather than intake-limited.
