# Stage 7 - Profit and repeatability

Reconciling seed, mow/rake/bale, storage, tests, spoilage, feed use and sale proceeds; repeating a cutting cycle and crossing the year boundary. Evidence **source-verified**; no run executed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Cost capture | Seed (planting), mow/rake/bale work orders, storage, tests (4,500 each), emergency feed and sale proceeds all post to the ledger | `registry-work-order-forage.ts`; `forage.ts#testForageLot`, `#advanceForageNight`; `markets.ts#sellForage` | source-verified | Pass |
| Spoilage | Night spoilage consumes inventory quantity and drops depleted lots; combustion posts a loss | `forage.ts:702-813` | source-verified | F23-A (Low) |
| Feed use | Home herd consumption uses `dailyForageAllowanceKgPerHead`; the budget closure buys only a deficit | `forage.ts#forageCoverDays`, `#advanceForageNight`; `livestock-nutrition.ts#dailyForageAllowanceKgPerHead` | source-verified | Pass |
| Sale proceeds | One cash posting per sale through `sellSpotLot` with RFV/spoilage pricing | `markets.ts:857-872` | source-verified | Pass |
| Second cycle | After baling, the windrow is baled and the field can be mowed again; mow refuses only while a non-terminal harvest/mow order exists | `registry-work-order-forage.ts:65-89` | source-verified | Pass |
| Rain damage | Curing is seeded-weather-driven and moisture raises spoilage and combustion risk | `forage.ts#advanceCuring`, `#advanceForageNight` | source-verified | Pass |
| Blocked baling | A windrow that is not ready returns a reason and enabling tool; no lot is minted | `registry-work-order-forage.ts` bale branch | source-verified | Pass |
| Depleted lots | A depleted lot is removed from the seam and cannot be tested or sold (`NOT_FOUND`) | `forage.ts:811,867`; `#testForageLot` | source-verified | Pass |
| Year boundary | Test `resultDay` is an absolute ordinal (`yearIndex*365+day+turnaround`), and stored lots persist across the year with continued spoilage | `forage.ts:1355-1356`; `#advanceForageNight` | source-verified | Pass |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** The enterprise's accounting paths are closed and every mechanic is source-wired, but no fixed-seed 365-day run was executed. Neither the reference baseline nor one seed establishes this persona's profitability.
