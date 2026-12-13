# Stage 10 - Byproducts and manure

**Status: Fully functional at source level (source-verified).** Swine manure accrues at 1.5 kg/head/day, is charged a Night handling wage, moves through the manure tools into storage/windrows or onto fields with nutrient accounting, and storage mass conservation is invariant-checked.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| 1.5 kg/head/day accrues | tick | `livestock-tick.ts#advanceHerdForTick` `animal.daily_manure_kg_per_head/4`; `livestock.ts#updateLivestock` adds `head*manureKgPerHead` | `herd.manureKg` | `get_herd_status` | asset | source-verified |
| Night handling wage | Night | `livestock-tick.ts` `MANURE_HANDLING_CENTS_PER_HEAD_DAY * headAfterFox` -> ledger | ledger | n/a | expense | source-verified |
| Land application with nutrients | `apply_manure` | `tools/registry/manure.ts` (pool draw, storage draw, acres, nutrient lines) | applications, storage | result | nutrient credit/cost | source-verified |
| Storage/windrow/sale | manure tools | `manure-storage.ts#moveManureToStorage`, `#drawManureFromStorage`, `grazing.ts#manureHandlingEconomics` | facility levels, windrows | status | cash/inventory | source-verified |
| No double credit; invariant catches bad stock | `apply_manure` + Night | `manure-invariants.ts#assertManureApplicationRecords` (`applied = yearOne - volatilized`, per-acre x acres), `#assertManureStorageMassConservation` | application records, levels | invariant throws | n/a | source-verified |
| Setback/capacity | `apply_manure` | `manure.ts` available-pool check, storage capacity; rejection reasons | n/a | rejection | none | source-verified |

## Trace

Each tick quarters the daily manure into the herd pool. At Night the per-head
handling wage posts. The manure tools are the only writers that draw from the pool
(or from storage), and they record the application with nutrient quantities that
the invariant hub reconciles. A caller cannot conjure kilograms or claim more
nutrients than the applied manure carries.

## Findings

None new. Manure nutrient content and the 2 c/kg value are provisional catalog
estimates.
