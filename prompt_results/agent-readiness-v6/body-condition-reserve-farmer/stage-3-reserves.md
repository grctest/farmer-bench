# Stage 3 - Reserves

Trace `manage_livestock action=reserves`, feed and water top-ups, quality reports, freeze effects, and nominal stored-feed valuation.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `manage_livestock` registered in `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; the `reserves` action is handled in `src/farmbench/tools/livestock/registry-livestock-depth.ts:215-247`. |
| Reachable | Needs a herd id; reads do not charge. |
| Executed | `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport` (`:297-355`) computes feed quality from stored value per kg (nominal 30 c/kg when unknown), frozen water fraction, usable feed/water, cover days and alerts; daily needs come from the animal catalog (`registry-livestock-depth.ts:219-247`). |
| Freeze effects | `waterFreezeFraction(tMinC, heated)` (`:102-124`) reduces usable water; the report's `waterQuality = 1 - frozenFraction * 0.9`. |
| Quality discounts | `feedQualityFromValue` and the water quality factor both shrink usable reserves before cover days. |
| Nominal valuation | `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30` (`:64`) is only a fallback when the herd has no stored-feed value; real value is `feedReserveValueCents / feedReserveKg`. |
| Effective | The same helpers feed `herdSufficiency` at the Night tick (`src/farmbench/engine/livestock-tick-helpers.ts:234-360`), so a top-up changes the next tick's sufficiency and mortality. |
| Observable | `feedDaysRemaining`, `waterDaysRemaining`, quality, frozen fraction and string alerts (`low feed quality`, `water frozen`, `feed under one day`, `water under one day`). |
| Recoverable | Enabling alerts point at `manage_livestock` (feed), `manage_water`, and `get_herd_status`. |

## Trace

- `manage_livestock action=reserves { herdId }` -> quality report -> days remaining.
- Feed top-up -> `feedReserveKg`/`feedReserveValueCents` rise -> sufficiency rises -> condition drift turns positive.
- Water top-up / heater -> `waterReserveL` and heated-water status rise -> frozen fraction falls.
- Caller `heatedWater` on this read is trusted as a label (L-66-1), while `get_herd_status` derives it from the installed heater.
