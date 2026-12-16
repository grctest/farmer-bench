# Stage 4 — First cut

**Verdict: fully functional.** The shared harvest gate checks flowering, cut window and annual count; the cut mints a bunch lot and leaves the stand open.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_field` (`field_work`, M/A/E) | source-verified |
| Reachable | pass | `flowerHarvestReady` requires flowering stand, open catalog window and cuts below the annual count | source-verified |
| Executed | pass | `applyFlowerHarvestCompletion` in `crop-completion.ts` (single settlement site), `harvestToInventory` | source-verified |
| Effective | pass | stand fraction consumed, unique provenance lot minted in `bunch`, stand reset for the next cut (`cutsThisYear` incremented) | source-verified |
| Observable | pass | harvest summary with bunch yield, cut number, grade | source-verified |
| Settled/durable | pass | lot value and stand state persist; labour posted per cut | source-verified |

## Trace

- Engine: `flowerHarvestReady` (`flower-contract.ts:130`), `applyFlowerHarvestCompletion` (`crop-completion.ts`), `harvestToInventory` (`harvest.ts`), `postFlowerCutLabour` (`labor.ts`).
- Gate re-check at completion: a booking inside the window cannot settle after it closes or after the cycle is exhausted.
- Persisted state: `FlowerCuttingState` (`cutsThisYear`, window), stand, inventory lot.
- Observation: harvest summary; flower enterprise observation.
- Ledger/NAV: cut labour wage liability, inventory value.
- Symbols: `FLOWER_GRADES`, `flowerBunchesToPounds`.

## Notes

The unit is `bunch`, not `bu`; mass-based nutrient/residue/cooling paths convert through `flowerBunchesToPounds`. The stand stays open after a non-final cut.
