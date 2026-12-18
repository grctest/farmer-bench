# Stage 5 — Economics (plug cost, labour, lost-batch risk vs established-crop sale over two cycles)

**Stage verdict: unreachable / not demonstrated on the recorded opening.** The economic loop is downstream of `F102-03`: no legal batch can be planted on the 40-acre opening, so no transplant-grown lot exists to sell. The arithmetic below is **source-derived** (catalog and published constants only); it is an upper-bound reconciliation, not a settlement or runtime outcome. No dispatcher probe was run.

Recorded frame as in [`README.md`](README.md).

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | Plug cost is published by `TRANSPLANT_CROPS[].costPerCellCents` and `raise_transplants` result `costCents`; readiness/cell cost preview is in the batch/observation views. Sale uses the ordinary crop sale tools; there is no separate "sell plugs" tool. | `src/farmbench/engine/transplants.ts#TRANSPLANT_CROPS`; `#cropAnimalExpansionToolEntries` (153); `observe-views.ts#buildObservation` | source-verified |
| Reachable | **Blocked** by `F102-03` before any work order settles. Cost/quantity inputs are not caller-forged: `cells` is validated and cost is engine-derived from `cells × costPerCellCents`. | `#raiseTransplants`; `#seedPopulationOutcome` | source-verified (arithmetic) |
| Executed | Plug cash is booked once (`seed` debit / `cash` credit) at raise. Planting work order binds resources via `maybeActivateCropWorkOrder`; no second seed lot is charged for transplants. Nursery climate energy posts nightly to utilities; scheduler charges bound labour/machine time on work-order activation. | `#raiseTransplants` (`postLedgerEntry`); `registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/engine/greenhouse-climate.ts#CLIMATE_ENERGY_CENTS` | source-verified |
| Effective (cost side) | Capital: nursery `0.5 ac × 1,800,000¢/ac = 900,000¢`; greenhouse `1 ac × 6,000,000¢/ac = 6,000,000¢`. Energy: vent 400¢ / heat 2,400¢ / closed 800¢ per nursery night × 28–35 nights = 11,200–84,000¢ per batch. Plug cost per acre for a full-target batch is table below. | `src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES`, `#protectedStructureCostCents`; `#CLIMATE_ENERGY_CENTS`; `#TRANSPLANT_CROPS` | source-verified |
| Effective (revenue side, upper bound) | Catalog gross ceiling = `yield_ceiling.quantity × base_price.amount_cents`. Engine settlement applies stress, grade/moisture discounts and `spotQuoteForLot`, so the catalog product is an upper bound, not cash. | `src/farmbench/catalog/data/crops/{pumpkin,dry_bean,potato,sugar_beet,cut_flowers,sunflower_flowers}.json`; `src/farmbench/engine/markets.ts#spotQuoteForLot`, `#sellSpotLot` | source-verified |
| No money mint | `sellSpotLot` validates against the engine quote; caller price above 2× quote is overridden; grade downgrade always cuts payable cash. No transplant-specific price override exists. | `lat.md/crops.md#Engine-authoritative settlement`; `markets.ts#spotQuoteForLot`, `#sellSpotLot` | source-verified |
| Settled/durable | Plug cost is already in the ledger at raise; the crop lot is graded and sold through the same outlet with one posting. NAV counts the structure via `state.structures`, not the standing batch. | `src/farmbench/engine/scoring.ts` (`structures` bucket); `protected-cultivation.ts#buildProtectedStructure` | source-verified |
| Repeatable / two cycles | A 28–35 day nursery window plus 650–1,550 GDD to maturity (≈54–129 days at the shared 12 GDD/day path) can fit two short-cycle flower crops inside 365 days in principle, but the second cycle needs a free destination field after the first harvest. On the recorded opening, cycle 1 never starts (`F102-03`). | `#TRANSPLANT_CROPS` (daysToReady); crop catalog GDD; `src/farmbench/engine/varieties.ts#SEASON_GDD_PER_DAY` | source-verified (arithmetic) |

## Source-derived reconciliation (per acre, full target population)

| Crop | Cells/ac (`seedRateSeedsPerAcre`) | Plug cost/ac (cell cost) | Catalog gross ceiling/ac | Plug ÷ gross | Two-cycle plug cost/ac |
|---|---|---|---|---|---|
| Pumpkin | 1.5 lb × 3,500 = 5,250 | 5,250 × 12¢ = 63,000¢ | 25,000 lb × 4¢ = 100,000¢ | 0.63 | 126,000¢ |
| Potato | 2,200 lb × 8 = 17,600 | 17,600 × 15¢ = 264,000¢ | 550 cwt × 1,200¢ = 660,000¢ | 0.40 | 528,000¢ |
| Dry bean | 105,000 seeds | 105,000 × 8¢ = 840,000¢ | 2,000 lb × 35¢ = 70,000¢ | **12.0** | 1,680,000¢ |
| Sugar beet | 55,000 seeds | 55,000 × 10¢ = 550,000¢ | 35 t × 4,800¢ = 168,000¢ | **3.27** | 1,100,000¢ |
| Cut flowers | 45,000 seeds | 45,000 × 12¢ = 540,000¢ | 12,000 bunch × 650¢ = 7,800,000¢ | 0.07 | 1,080,000¢ |
| Sunflower flowers | 18,000 seeds | 18,000 × 15¢ = 270,000¢ | 5,400 bunch × 900¢ = 4,860,000¢ | 0.06 | 540,000¢ |

Reading: plug cost alone consumes 63% of pumpkin's theoretical gross and 40% of potato's, before labour, energy, grade discounts, or the $9,000–$60,000 structure; dry bean and sugar beet are plug-cost-negative even at the catalog ceiling. Flowers are the only comfortably positive candidates, which is consistent with `TRANSPLANT_CROPS` having gained `cut_flowers` and `sunflower_flowers`. Lost-batch risk is material: disease pressure can remove up to 1.5 health points/night, so a 28–35 night humid window can cost up to ~42–53 health points, and an expired batch is pruned with the full plug cost sunk.

**None of this is realizable on the recorded opening**, because the required cells for even 20% of a 40-acre target (42,000 for pumpkin; up to 840,000 for dry bean) exceed `MAX_TRANSPLANT_CELLS = 20,000` (`F102-03`). The two-cycle reconciliation therefore fails at stage 2, not at sale.

## Evidence matrix

| Claim | Evidence class | Source | Verdict |
|---|---|---|---|
| Plug cost is engine-derived and booked once | source-verified | `#raiseTransplants` ledger post | Pass |
| No second seed lot charged | source-verified | `#createPlantingWorkOrder` `options.transplantBatch` path | Pass |
| Sale outlets share the engine quote gate | source-verified | `markets.ts#spotQuoteForLot`/`#sellSpotLot` | Pass (parity intact) |
| Structure and energy costs are live | source-verified | `#PROTECTED_STRUCTURES`, `#CLIMATE_ENERGY_CENTS` | Pass |
| Two-cycle plug-vs-sale is achievable on recorded opening | source-verified (arithmetic) | `#seedPopulationOutcome` + `MAX_TRANSPLANT_CELLS` | **FAIL — blocked by `F102-03`** |
| Weather factor bounded 0.9–1.0 | source-verified | `#weatherFactorForNightMin` | `F102-02` (Low) |

## Findings touching this stage

- `F102-03` (**Critical**) prevents the economic loop from starting; this is the operative economic blocker, not a pricing bug.
- `F102-02` (**Low**) means a cold night can discount but never kill establishment through the weather factor; economic lost-batch risk is carried by disease-driven health, not by cold.
- No independent pricing/mint finding was found: the sale authority and NAV buckets are shared with ordinary crops and remain source-verified intact.
