# Reserves

## Scope

Trace `manage_livestock action=reserves`, feed and water top-ups, quality reports, freeze effects, and nominal stored-feed valuation.

## Status

- Evidence class: `source-verified` only
- Runtime probe: not performed
- Stage gates: **Exposed** ✓, **Reachable** ✓, **Executed** ✓, **Effective** ✓, **Observable** ~, **Settled** ✓, **Repeatable** ✓
- Outcome: **partially functional** — the reserve mechanics work for the herd path, but the report surfaces omit persisted water quality/sizing (F-06), the observation report uses wrong default thresholds (F-04), and some helpers are dead (F-01, F-02, F-10).

## Evidence matrix

| Gate | Surface | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Exposed | `manage_livestock` (`reserves`, `feed`, `water`), `manage_water` | `livestock.ts#livestockToolEntries` (order 81, 81.2); action table `MANAGE_LIVESTOCK_ACTIONS` | `source-verified` | all actions registered; one entry each |
| Exposed | `manage_water` | `livestock.ts#livestockToolEntries` order 81.2 | `source-verified` | delegates to the same `water` handler |
| Reachable | herd prerequisite | `available: state.livestock.length > 0`; prerequisite `livestock` | `source-verified` | action reachable with a herd |
| Executed | `action=reserves` | `registry-livestock-depth.ts#manageLivestockDepth` (line 217) | `source-verified` | reads `reserveQualityReport`, returns quality/cover/alerts |
| Executed | `action=feed` | `registry-livestock.ts#feedLivestock` | `source-verified` | debits the named inventory lot(s), credits `feedReserveKg`, `feedReserveValueCents`, `feedQuality` |
| Executed | `action=water` / `manage_water fill` | `registry-livestock.ts` water handler (fill/test/treat/thaw/repair) | `source-verified` | caps fill at one current-day need (1.5× drought); posts thaw/treat/repair ledger entries |
| Effective | reserve quality | `livestock-reserves.ts#feedQualityFromValue` (nominal 30 c/kg), `waterQualityFromTest` (nitrate 200 ppm / salinity 8 ppt), `waterFreezeFraction` (−5 C → 75%, −15 C → 100%) | `source-verified` | quality shares change sufficiency and mortality |
| Effective | stored feed value | `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30` | `source-verified` | used for starter reserve, quality baseline, forage budget valuation, and `winterTopUp` |
| Effective | freeze effect | `livestock-tick-helpers.ts#waterAvailabilityForHerd` → `drinkableWaterShare` | `source-verified` | only drinkable share is consumed; frozen water stays in the physical reserve |
| Observable | reserve report | `livestock-reserves.ts#reserveQualityReport` | `source-verified` | returns `feedQuality`, `waterQuality`, `frozenWaterFraction`, usable kg/L, cover days, alerts |
| Observable | `get_herd_status` reserves | `foundation.ts#herdStatus` | `source-verified` | passes catalog needs and weather, **not** persisted water quality/sizing or heated flag (F-06) |
| Observable | observation nutrition | `observe-alerts.ts#herdDecisionProjection` + `RESERVE_REPORT_INPUT` | `source-verified` | uses fixed 5 kg / 30 L / 10 C defaults (F-04) |
| Settled | ledger/NAV | `scoring.ts#collectRawSums` adds `feedReserveValueCents` to inventory; `postLedgerEntry` for thaw/treat/repair | `source-verified` | stored feed value enters NAV once |
| Repeatable | second cycle | fill/feed handlers are repeatable; inventory debits are bounded by lot quantity | `source-verified` | no once-key on reserve fill; water capped per day |

## Complete trace

- **Public surface:** `manage_livestock` action `reserves` (report), `feed` (top-up), `water` (fill/thaw/test/treat/repair), plus `manage_water` (same water handler with `action: 'water'`). `get_herd_status` publishes `reserves`.
- **Registration and availability:** `livestockToolEntries` (`manage_livestock` order 81, `manage_water` order 81.2), both `available: state.livestock.length > 0`, prerequisite `livestock`. Provider schema merges `fallbackArgKeysFor`, which includes `tMinC`, `heatedWater`, `mode`, `herdId`, `quantityL`, `lots`.
- **Handler:** `manageLivestock` → `manageLivestockDepth` (`reserves`) / `feedLivestock` / water handler. The `reserves` report reads `dailyWeather(seed, day).tMinC` unless `tMinC` is passed, and uses the catalog `daily_feed_kg_per_head` / `daily_water_l_per_head`.
- **Engine mutation:** feed moves kg from an inventory lot to `herd.feedReserveKg` and value to `feedReserveValueCents`; water adds to `waterReserveL` capped at one day's need; thaw sets `waterQuality.heated`; test/repair post ledger entries.
- **Night caller:** `createLivestockSystem` (via `createStandardSystems`) computes `feedNeedPerHead` (winter ration or cold uplift), runs `topUpWinterReserve` for stored hay/silage, derives `feedQuality` (hazard lot can scale it down) and `waterAvailabilityForHerd`, and hands both to `updateLivestock`.
- **Persisted state and invariants:** `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `feedQuality`, `waterQuality` (qualityScore/frozenFraction/heated/troughs/flow) validated by `invariants-livestock.ts#assertLivestock` (non-negative).
- **Observation/alert:** `reserveQualityReport` emits `low feed quality`, `water frozen`, `feed under one day`, `water under one day`; `reserveAlerts` (observation) emits feed cover, frozen water and falling-condition alerts with `manage_livestock` / `manage_water` / `get_herd_status`.
- **Ledger/NAV settlement:** `postLedgerEntry` books thaw/treat/repair and feed intake is valued into the reserve (inventory debit already paid at purchase); `collectRawSums` in `scoring.ts` adds `feedReserveValueCents` to inventory NAV.
- **Repeatability and economy:** fill and feed are repeatable; water fill is capped at remaining daily headroom (rejection `VALIDATION_ERROR` with `maximumFillL`), and feed top-ups are limited by the lot quantity.

## Findings referenced

- F-01 (Low) — `reserveCoverageDaysForHerd` has no caller.
- F-02 (Low) — deprecated `allocateSequentialShares` alias has no caller.
- F-10 (Low) — `publishedReserveStatus` has no caller.
- F-04 (High) — observation/alert reserve thresholds are generic, not species-specific.
- F-06 (Medium) — report omissions for water quality/sizing and heated state.

