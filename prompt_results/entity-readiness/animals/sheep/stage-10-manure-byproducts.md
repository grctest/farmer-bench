# Stage 10 - Byproducts and manure

**Status: Fully functional at source level (source-verified).** Manure accrues per head per tick, is charged a handling wage at Night, can be applied to fields or moved into storage/windrows, and storage mass conservation is invariant-checked.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| ~1 kg/head/day accrues | tick | `livestock-tick.ts#advanceHerdForTick` passes `manureKgPerHead: animal.daily_manure_kg_per_head / 4`; `livestock.ts#updateLivestock` adds `head * manureKgPerHead` | `herd.manureKg` | `get_herd_status` | n/a (asset) | source-verified |
| Handling wage posted at Night | Night | `livestock-tick.ts` `MANURE_HANDLING_CENTS_PER_HEAD_DAY * headAfterFox` -> ledger | ledger | n/a | expense | source-verified |
| Apply to land | `apply_manure` | `src/farmbench/tools/registry/manure.ts` (herd pool draw, storage draw, acreage/nutrient settlement) | `herd.manureKg`, storage, field applications | result | nutrient credit / cost | source-verified |
| Sell / store / compost | manure tools | `manure-storage.ts#drawManureFromStorage`, `#moveManureToStorage`, `grazing.ts#manureHandlingEconomics` | storage facility levels, windrows | status | cash/inventory | source-verified |
| Setback and capacity | `apply_manure`, storage | `manure.ts` capacity check (`availableManureKg`), field application records; `manure-invariants.ts#assertManureApplicationRecords`, `#assertManureStorageMassConservation` | application records, facility levels | rejection reason | none | source-verified |
| Paddock deposition distinct from store | grazing | `grazing.ts#grazePaddock` / `#advancePaddocksNight` vs `herd.manureKg` | paddock state, herd pool | paddock readout | pasture nutrient | source-verified |
| Survives the phase boundary | persistence | `herd.manureKg` is a plain herd field; canonical JSON persists it | snapshot | next tick read | n/a | source-verified |

## Trace

Each livestock tick adds a quarter-day of manure to the herd pool. At Night the
per-head handling wage is posted. The pool is the only source the manure tools
draw from, so a caller cannot conjure kilograms: `apply_manure` checks the herd
pool before drawing, then storage, and records the application with nutrient
accounting. Storage levels are reconciled against filled/applied/hauled/windrow
mass by the invariant hub on validated ticks.

## Findings

None new. The one caveat is that paddock deposition and the herd pool are separate
ledgers by design (`grazing.ts` nutrient return vs `herd.manureKg`), and manure is
priced at a provisional 2 c/kg catalog value.
