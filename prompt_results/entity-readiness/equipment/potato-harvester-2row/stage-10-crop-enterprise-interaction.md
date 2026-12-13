# Stage 10: Interaction with the crop enterprise

Verdict: **Partial**, with finding **HARV-03** (stone shapes the cure forecast but not the settled cure).

## Evidence matrix

| Trace element | Evidence |
|---|---|
| Lift | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`: biological yield from `yieldPotentialPerAcre × cumulativeQuality`, quality factors and lot mint (`:1295`). |
| Bruise | `bruisePct` derived from rock damage and delay (`crop-completion-harvest.ts:1132-1140`); bruise grade ceiling US No. 2 at ≥10, sample at ≥25 (`:1155-1170`). |
| Stone dockage | `stoneBruiseDockagePct(stoneLoad) × sensitivity` applied to harvested quantity (`:690-710`, `:1315`). |
| Harvester strike | Seeded damage roll, 8,500¢ × load repair and condition loss (`:269-315`). |
| Cure (settlement) | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` called at `:917` with soil temp, delay, blight, cumulative quality, excess N and days-before-maturity; **no stone/bruise input**. |
| Cure (forecast) | `#potatoFieldCureForecast` (`crop-quality.ts:214-245`) **folds stone** into delay (+2 days/class), blight (+0.05/class) and quality (−0.05/class) before calling the same cure function. |
| Blight quality | `#potatoBlightQuality(pressure)` (`:106-109`); no stone input. |
| Grade assembly | Bruise ceiling combined with cure grade in `produceHoldingLoss` (`:917-940`). |
| Observation | Harvest explain block (`observe-views.ts#harvestExplainView`), field status stone/bruise risk (stone audit), alerts `observe-alerts.ts:1433`. |
| Persisted state | Lot `bruisePct`, `storageQuality`, grade; stand cumulative quality. |
| Ledger / NAV | Lot value at settlement; stone strike repair posting. |
| Evidence class | source-verified. |

## Assessment

The lift is consequential: stone load cuts harvested quantity, can strike the machine, and sets a bruise grade ceiling; cure storability and grade are booked into the lot and survive into sale. A stony or frosted field really does produce a grade haircut, not just a notice.

The parity gap is that the read-only cure forecast charges stone while the settled cure does not: an agent that trusts `potatoFieldCureForecast` will expect a lower grade than settlement can deliver (except through the separate bruise ceiling). One authority should own the stone term.

## Gaps

- **HARV-03** (Medium): pass persisted stone into the settlement cure or remove it from the forecast.
- Related: `potatoBlightQuality` remains a pure pressure curve (same class as STONE-01 on the stone picker); noted, not double-counted.
