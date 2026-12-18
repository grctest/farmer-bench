# Stage 10 - Byproducts and manure

**Verdict: partial.** No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Manure volume | 25 kg/head/day | `animals.json` `daily_manure_kg_per_head 25`; `livestock-tick.ts` passes `daily_manure_kg_per_head / 4` to `updateLivestock` each tick (four ticks/day) | source-verified | met |
| Manure carries N/P/K | realistic profile | `src/farmbench/engine/manure-application.ts#MANURE_PROFILES.dairy_liquid_slurry` `{ nutrientBasis: thousand_gallons, nitrogenLb 24, phosphorusP2o5Lb 12, potassiumK2oLb 22, yearOneNitrogenAvailability 0.55 }`; `#MANURE_PROFILE_BY_SPECIES.dairy_cow` maps to it | source-verified | met |
| Manure persists as a stock | yes | `HerdState.manureKg` plus manure-storage facility state (`manure-state.ts`); `apply_manure` draws stored mass; `sell_bulk_lot` sells manure lots at catalog 2¢/kg. | source-verified | met |
| Land application respects setback and nutrient plan | yes | `apply_manure` validates setback and winter-spread rules (Dec 21-Apr 1 snow ban; frozen ban Feb 1-Apr 1), records unsafe applications as violations with reduced efficacy instead of refusing; MMP cadence and penalties are the compliance path. | source-verified | met |
| Crop side receives nutrients exactly once | yes | `assertManureApplicationRecords` enforces `applied = yearOne - volatilized` and per-acre x acres = total within 1e-8; soil receives one application. | source-verified | met |
| Calf is a real inventory animal with value and colostrum-dependent health | yes | `newbornHead` is carried on the dairy herd with a 3-day newborn flag; colostrum litres are recorded at calving and `colostrumMortalityInputs` feeds neonatal mortality; weaning can move eligible young stock to the `beef-calf` product (150,000¢/head). It is head on the dam's herd, not a separate calf inventory lot. | source-verified | partial |
| Invariants catch negative/duplicated manure and calf stock | yes | `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation` reconciles facility levels to filled minus applied/hauled/windrow within 1 kg with caps; `invariants-livestock.ts#assertLivestock` bounds herd fields. A duplicate manure id would fail the hub's unique-id sweep. | source-verified | met (manure), partial (calf is herd head) |

## Trace

- Tools: `apply_manure`, `activate_pollution_rider`, `sell_bulk_lot` (`manureToolEntries`), `manage_livestock action=manure`, weaning tools.
- Handler: `src/farmbench/tools/registry/manure.ts#manureToolEntries`.
- Engine: `manure-application.ts` profiles and winter rules; `livestock-tick.ts` manure accrual; `livestock-nutrition.ts` colostrum; `livestock-growth.ts#weanEligibility`, `#weanedSaleProductId`.
- Night: manure accrual; disposal compounding for dead stock.
- Persisted: herd `manureKg`, storage facilities, application records, nutrient plan.
- Observation: manure desk, storage gauges, MMP status.
- Ledger/NAV: storage facility NAV, application costs, manure sale.
- Invariants: mass conservation, application nutrient accounting, five-year plan retention.

## Notes / limits

- Manure is credited as it accumulates on the herd; a storage facility is needed to hold it before spreading, and the mass invariant ties facility level to the ledger of fills and draws.
- The calf has a priced sale path and a health path, but there is no independent calf asset row to reconcile at birth.
