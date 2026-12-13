# Stage 11 - Death, disposal and disease failure

## Verdict

**Partially functional.** Night deaths are removed from pond stock, charged a cash disposal cost and never become saleable inventory; mass mortality and disease pressure are durable and observable. The stocking asset is not written down for deaths (FP-05), and a disease-collapsed crop lands in the unsellable C dead end (FP-06).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Death | `mortality = 0.005 * (1 + stress)` per stocked Night; integer survivors removed from `fingerlings` | `advanceAquacultureNight` | source-verified |
| Disposal cost | `deaths * 5c` posted `losses` debit / `cash` credit | `advanceAquacultureNight`, `POND_MORTALITY_DISPOSAL_CENTS_PER_FISH` | source-verified |
| Dead fish never cash | Dead fish are only a count reduction; no dead-fish lot is created. The sale guard refuses lots with grade `dead` or non-positive quantity (`DEAD_FISH_NOT_SALEABLE`), refusal-only | `sellFish` | source-verified |
| Durable/observable | `healthPct`, `survivalPct`, `worstNightDeaths` (+year/day), `diseasePressurePct`, `oxygenPct` persist; `POND_MORTALITY`, mass-mortality, oxygen and disease notices fire | `FishPondState`, `advanceAquacultureNight` | source-verified |
| Disease failure reaches economics | Health -> harvest grade (A/B/C); growth stops below 50 health; C is unsellable; mortality lowers pounds | `harvestFishPond`, `fishGrade`, `fishLotConsumptionBlock` | source-verified |
| Bounded failure | Survival floors at 40%, health at 30: a pond cannot be wiped out, and disease is monotone-recorded | `advanceAquacultureNight` | source-verified |
| **No asset write-down** | Deaths reduce the pond stock but never relieve the `livestock` ledger asset created at stocking | `stockFishPond`, `advanceAquacultureNight` | source-verified (FP-05) |
| Rollback | Harvest after mortality uses the surviving count (no second survival multiplier); a refused harvest leaves state unchanged | `harvestFishPond` | source-verified |

## Trace

Death is economically real: it cuts the harvested pounds, costs 5c/fish to dispose and lowers survival, which feeds disease pressure. It is also bounded, so the failure mode is a low-grade, low-pound harvest rather than a wiped pond. The path from disease failure to money runs through grade and pounds, not through a condemned lot: a heavily stressed pond harvests C fish that no outlet accepts, which is a durable loss with no cash recovery.

## Findings

- **FP-05 (Medium)** - stocking capital is never written down for deaths or relieved at harvest.
- **FP-06 (High)** - disease-driven C-grade harvest is unsellable.
