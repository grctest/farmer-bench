# Stage 13 - Profit, invariants and repeatability

## Verdict

**Partially functional; economic result not established.** Rotation memory, invariants and guard paths are durable, but no fixed-seed `corn_early` year was run, and the economic thesis (frost escape justifies the hybrid) is a weather-dependent claim. Published magnitudes carry low-confidence provenance (CE-05).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Costs | Seed at the -4% premium, fertilizer, lime, protection, 53 L/ha planting, fuel, drying (4-8c/pt), shrink (1.3-1.4c/pt), freight, insurance, custom work post through the ledger | input/machinery/marketing handlers, `postLedgerEntry` | source-verified |
| Revenue | Graded sale at 460c/bu reference through `settledLotPriceCents` | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| NAV | Inventory lots, growing crop, machinery and land in NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified |
| Invariants | Per-tick state validation | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Rotation durability | Field history drives the continuous-corn penalty (corn and corn_early count together) and soil memory | `src/farmbench/engine/yield.ts#continuousCornFactorForHistory`, `#soilMemoryYieldFactor` | source-verified |
| Guard paths | Late/voided planting, untrafficable field, broken combine, wet bin all refuse or price without state corruption | stages 4, 6, 9, 11, 12 | source-verified |
| **Provenance** | Every `corn_early` catalog magnitude declares `confidence: low` | `src/farmbench/catalog/data/crops/corn_early.json` | source-verified (CE-05) |
| **Fixed-seed year** | Not executed | - | not re-probed |

## Source arithmetic (one acre, catalog rates)

- Ceiling 195 bu/ac x 460c/bu = 89,700c/ac gross before moisture, grade and losses.
- The 96% variety factor lowers the effective potential to 187.2 bu/ac (also the provisional RMA APH); the -4% seed premium lowers seed cost.
- N reference 150 lb/ac; at 0.9 lb N/bu removal a 195 bu crop exports ~175 lb N.
- The hybrid's edge is timing, not tonnage: versus 220 bu/ac full-season corn it gives up 25 bu/ac of ceiling to mature ~8 catalog days earlier (1,250 vs 1,425 GDD), which pays only when a late frost or short season would hit full-season corn.

These are bounds, not a profit proof.

## Findings

- **CE-05 (Low)** - low-confidence provenance on the hybrid's magnitudes.
