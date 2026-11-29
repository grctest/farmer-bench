# Stage 2 — Housing and siting (swine, rerun3)

Verified current: confinement cap (100 head) is enforced at purchase and by the daily tick; welfare reads persisted housing/density/ventilation. No pre-purchase manure-setback brief. Verdict: mostly functional (SW-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 100-head cap at purchase | `livestock-constants.ts#HERD_HOUSING_CAPS.swine=100`; `registry-livestock-sales.ts#HERD_CAPACITY_CAPS.swine=100` | source-verified | pass |
| Cap at tick | `livestock-tick.ts#advanceHerdForTick` reads housing caps | source-verified | pass |
| Facility variants | `catalog/data/products/housing.json` facility ids/capacities; buy-side `facilityId` check (`:1585-1611`) | source-verified | pass; unknown/full facility rejected |
| Welfare from state | `livestock-welfare.ts#herdWelfare` | source-verified | pass |
| Water/ventilation thermal effect | `livestock-ration.ts#heatIntakeFactor`, `livestock-tick.ts` thermal state | source-verified | pass |
| Pre-purchase setback brief | buy-side brief | source-verified | SW-04 |

## Full trace

- **Tool/action:** `buy_livestock(facilityId)`, `manage_livestock action:shelter/microclimate`.
- **Handler:** validates `facilityId` exists and `currentHead + head <= facility.design_head_capacity`; rejects otherwise before ledger.
- **Night caller:** `advanceHerdForTick` applies persisted housing, density and ventilation to intake and welfare.
- **Persisted state:** `herd.housing`, `herd.facilityId`, microclimate flags; invariants on stock.
- **Observation:** `herdWelfare` and thermal alerts in `buildObservation`.

## Findings / now-fixed

- SW-04 (Medium): no single pre-purchase manure-setback siting brief; setbacks live in environmental tools only.
- Now-fixed: facilities resolvable and capped; welfare reads persisted state rather than a caller label.
