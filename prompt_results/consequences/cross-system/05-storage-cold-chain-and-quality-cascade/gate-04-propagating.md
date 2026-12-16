# Gate 4 - Propagating

**Verdict: PASS**

- Evidence class: source-verified.
- Grain: bin -> dryer -> elevator/buyer through the same lot (`src/farmbench/engine/drying.ts#effectiveGradeForLot` read by `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`); co-storage spreads risk by persisted mate indexes (`#coStoredContagionUplift`, `#applyCoStoredRiskIndexesNight`).
- Milk: herd SCC/temperature -> `src/farmbench/engine/dairy-operations.ts#milkOutletBlock` -> processor and alternate outlets.
- Eggs: floor-egg contamination follows the collected lot (`src/farmbench/engine/food-safety.ts#eggLotContaminationShare`), refused at every outlet.
- Forage: bale provenance lot + ordinary hay lot; ration consumes it (`src/farmbench/engine/forage.ts`).
- Produce/flower: graded lot -> wash/pack -> florist/donation.
- Honey: colony hold -> lot -> bottler.
- Fish: pond health -> `fishGrade` at harvest -> lot block.
- Donation/neighbour: `src/farmbench/engine/community.ts#neighbourSaleBlock` and `#donationOutletDecision` reuse `src/farmbench/engine/food-safety.ts#sharedOutletLotBlock`.
