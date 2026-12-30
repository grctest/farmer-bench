# Gate 8 — Valued and refused correctly

Evidence class: `source-verified`.

## One truth from grade/condition/contamination to every outlet

| Asset / lot | Grade/quality truth | Outlets that read it | Refusal path | Source symbol |
|---|---|---|---|---|
| Potato / sugar-beet lot | persisted `lot.grade` + `storageQuality` (`sugarContentPct`, `tarePct`, `storability`, `storageLossPct`) | `sell_spot` (`settledLotPriceCents` / `qualityAdjustedPriceCents`), `sell_direct`, coop, direct outlets | `assertLotSaleable` (bushel), `lienSaleStatusForLot`, buyer `accepted_grades` | `market-sale-paths.ts`, `elevator.ts:408`, `market-channels.ts` |
| Flower bunch lot | `persistedFlowerSaleGrade` (worst of stamped `lot.grade` and `flowerQuality.grade`; defaults `cull`), cooler failure downgrades to `cull` | `florist_direct` (accepts florist_a/b/c), `flower_cull` (cull only), `settle_florist_demand` | `flowerLotCoolingGate` (`COOLING_REQUIRED`), `cull` rejected at florist channel → `disposeFlowerLot` | `flower-quality.ts:340`; `market-channels.ts` `directSaleEffectiveGrade`; `flower-enterprise.ts:478` |
| Ornamental mass paths | `bushelOnlyLotBlock` / `flowerLotMassPathRefusal` | elevator, futures, drying, insurance, oil_crush | `NON_BUSHEL_LOT` / `FLOWER_BUNCH_ONLY` | `market-sale-paths.ts:307`; `flower-enterprise.ts:62` |
| Contaminated / cull lot | `lot.grade` (`sample`, `cull`), `storageQuality` (DON, mycotoxin, pest-contaminated) | `directSaleEffectiveGrade` (worst of effective grade and flower grade), `settledLotPriceCents` | `UNACCEPTED_GRADE`; `refusedLotDisposal` (forced sale) | `market-channels.ts`, `drying.ts#effectiveGradeForLot`, `market-sale-paths.ts` |
| Implement / structure | `condition`, `fullConditionValueCents`, `resaleValueCents` written via `withRecomputedResale` | `computeNav` machinery bucket, `auctionRealisedGrossCents`, `resaleValueAtCondition`, `pledgedCollateralValueCents` | machine cannot be leased/auctioned while leased; `machineGrounded` blocks work | `machinery.ts:493,2058`; `scoring.ts:862`; `credit.ts` |
| Leased / liened asset or lot | lease expiry; `lienSaleStatusForLot` | auction / sale / disposal | pledged refusal; leased past term refused by bind | `lender.ts`, `machine-capability.ts` |
| Storm-damaged structure / cooler | `condition` + `fullResaleValueCents` (one write) | NAV structures bucket + structure sale quote | failed cooler → `COOLING_REQUIRED` | `infrastructure-assets.ts#applyStructureWeatherDamage`; `machinery.ts#structureResaleValueAtCondition` |

## No-caller-upgrade checks

- `harvestToInventory` receives grade/value from `applyHarvestCompletion`; caller grade/price keys are ignored (`IGNORED_SALE_PRICE_ARGS`; `REJECTED_PRICE_ARG_KEYS`).
- Flower sales ignore caller grade/price/setpoint args and echo them in `ignoredArgs`; `persistedFlowerSaleGrade` is the single reader.
- `worstGrade` resolves stacked grades to the deepest haircut; a cull lot cannot be relabelled to florist grade.
- `cull` disposal is mandatory at 25 c/bunch and mints no revenue; donation/feed diversion cannot launder (no flower feed path; mass-path refusal).
- `assertLotSaleable` is shared by elevator and direct channels; a lot that fails moisture or is ornamental is rejected consistently.
- Implement resale, auction and collateral all consume the same `resaleValueCents` written by `withRecomputedResale`; no second value authority was found in this scope.
- `GRADE_DISCOUNTS`: `florist_a 0`, `florist_b 0.08`, `florist_c 0.22`, `cull 0.65`; `US No. 1 0`, `US No. 2 0.02`, `sample 0.15`; `cull` lot at `flower_cull` −60 %.

## Known asymmetry

- `settleFloristDemand` prices a partial lot's leftover by stamping the remainder `cull` (not removing it), so a subsequent `sell_direct` call can dispose those bunches at 25 c/bunch; the florist channel cannot sell them again. No double sale; only the leftover grade drop is immediate.

## Verdict

**Functional** — root and flower lots and implementations are valued and refused from the same persisted grade/condition truth on all outlets found. The missing specialist cleanout only removes a contamination seam; existing grade truth is not bypassable.
