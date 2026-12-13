# Stage 13 - Profit, invariants and repeatability

## Verdict

**Partially functional; economic result not established.** Ledger, NAV, invariants and multi-year rotation memory are durable, and the guard paths fail safely. No fixed-seed corn year was run, and the published magnitudes carry low-confidence provenance (CG-08).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Costs | Seed (catalog/variety premium), fertilizer, lime, crop protection, fuel, drying, freight, insurance and custom work post through the ledger at their tools | inputs/field-work/machinery/marketing tool handlers, `postLedgerEntry` | source-verified |
| Revenue | Sales post cash or receivables with the settlement ticket; deliveries against a contract settle on the same price authority | `settledLotPriceCents`, `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |
| Inventory/NAV | Harvested lots are inventory at lot value; growing crops and perennial stands are NAV buckets; machinery and land are NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | Every tick validates field/stand/inventory/lot/ledger structure; harvested lots carry bounded quality | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Year boundary | Field history persists and drives next season's continuous-corn penalty; weed seedbank, herbicide carryover, phosphorus stratification and erosion persist in soil memory | `continuousCornFactorForHistory`, `soilMemoryYieldFactor`, `applyHarvestFieldChanges` | source-verified |
| Guard paths | Late planting (coverage void), untrafficable field (work refused with reason), broken combine (rock downtime/repair), wet bin (severe gate) all refuse or price without corrupting state | stages 4, 6, 9, 11, 12 | source-verified |
| **Provenance caveat** | Every corn catalog magnitude declares `confidence: low` (calendar fs25, GDD estimate, seeding estimate, yield USDA NASS low, economics estimate) | `src/farmbench/catalog/data/crops/corn.json` (`provenance`) | source-verified (CG-08) |
| **Fixed-seed year** | Not executed (rules forbid the full suite; no dispatcher probe authorised) | - | not re-probed |

## Source arithmetic (one acre, catalog rates)

- Potential at 33,500 seeds x 0.955 stand = ~32,000 plants/ac; yield ceiling 220 bu/ac.
- At the 460c/bu spot reference, the ceiling is 101,200c/ac of gross grain before quality and moisture losses.
- Corn N reference 148 lb/ac with no automatic credit; removal near 0.9 lb N/bu means a 220 bu crop exports ~198 lb N, so achieving the ceiling requires applied N or high soil N.
- A wet 25% lot is above the 22% severe gate and must be dried before any elevator sale; drying fuel is 0.02 gal/bu per moisture point.

These are catalog-derived bounds, not a profit proof.

## Findings

- **CG-08 (Low)** - corn economic magnitudes carry low-confidence provenance and should be treated as provisional.
