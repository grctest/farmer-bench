# Gate 10 — Repeatable and economical

**Verdict: Partial.** A second soybean season is reachable once the first stand is harvested (the stand clears at completion), and guard paths fail safely rather than throwing. An unharvested stand blocks the field, which is correct as "no free reset" but makes the second season depend on a year-late near-total-loss harvest or a failed-stand termination. Economically the crop is positive at catalog bands; support cost is reported separately from viability.

| Trace item | Soybean evidence |
|---|---|
| Public tool/action and schema | Second-season `plant_field`, `harvest_field`, `sell_spot`. |
| Registration and availability predicate | Same tools; a field with an existing stand refuses planting until replant/termination (`applyPlantCompletion` throws unless `replant` on a failed stand). |
| Handler | `registry-work-order-planting.ts#createPlantingWorkOrder`, `crop-completion.ts#applyPlantCompletion`. |
| Engine mutation | Harvest clears the stand and writes history; the next plant reads it for rotation fitness. |
| Scheduler/Night caller | Same tick; day 365 rollover keeps history and soil. |
| Persisted state | Four-season `fieldHistory`, soil N pool, seedbank, ledger. |
| Observation/alert | Rotation readiness and planting-window deadlines for the next crop. |
| Recovery action | `get_replant_advice`; late-season replant economics (`replantEconomics`). |
| Buyer/disposal gate | Same as gate 8. |
| Ledger/NAV settlement | Second harvest mints a new lot; ledger keeps balanced; NAV recomputed. |
| Exact source symbol | `catalog/crops.ts#findCropDefinition`; `crop-completion-harvest.ts` stand clearing + `withHarvestHistoryOncePerCropYear`; `timing-curves.ts#replantEconomics`, `#replantTriggered` (soybean threshold 65,000 plants/ac, target 135,000, deadline day 161). |
| Evidence class | source-verified; committed-artifact for the catalog bands. |

**Economy (estimate, catalog arithmetic, not a run).** At the 70 bu/ac ceiling × 1,150¢ = 80,500¢/ac gross; seed is the 10% floor (8,050¢/ac); the 40 lb N credit is ~2,200¢/ac at 55¢/lb; a following corn crop gets the +2% legume quality credit. At the RMA projected price/APH (1,109¢ × 62 bu) gross is 68,758¢/ac. These are catalog sums with no labour, fuel, drying, interest or taxes; they show a positive margin sketch, not profitability under an agent's actual management.

**Support versus viability.** The defects in this audit (F1–F5) are support defects: they change whether consequences are correctly modelled, not whether the crop can be grown. None of the traced guard paths throws a harness error on a normal input; the catalog/window guards return named tool codes (`NOT_A_COVER`, `ELEVATOR_REJECTED`, `BIN_FULL`, `OUTSIDE_HARVEST_WINDOW` for the crops that enforce it). No runtime evidence exists for a second season terminating without harness faults.
