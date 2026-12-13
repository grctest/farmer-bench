# Gate 1 - Triggerable and reachable (winter wheat)

**Verdict: Partial.** Every failure mode is reachable in a 730-day run; the
default 365-day run cannot reach the harvest window, so the "unharvested"
failure is trivially reachable there.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `terminate_crop`, `manage_storage`, `sell_grain`, straw sale/bale tools, `get_field_status`, `get_replant_advice`, insurance/FSA tools. `tools/registry.ts#TOOL_REGISTRY`. |
| Registration and availability predicate | Planting: `registry-work-order-planting.ts` (catalog window, soil temp, frost gate, final planting). Harvest: `registry-work-order-harvest.ts#createHarvestWorkOrder` (mature gate :278-300, trafficability :300, priced :305, dated window :324-360). Storage: `market-system.ts`. |
| Handler | `crop-completion.ts#applyCropWorkOrderCompletion`; `#applyHarvestCompletion` (:1776); `terminate_crop` (:1721-1732). |
| Engine mutation | Stand creation with `vernalizationHours`, GDD and quality history; chill credited at Night (`agronomy.ts` :1955-1965 via `chill-photoperiod.ts#nightChillHoursForSoilTemp`); harvest clears the stand, creates grain and straw lots, writes history. |
| Scheduler/Night caller | `tick.ts#runTick`; agronomy tick (`agronomy.ts`); Night storage (`market-system.ts`). |
| Persisted state | `cropStand.vernalizationHours/stage/gddAccrued`, `field.fieldHistory`, soil nutrients, grain/straw lots, ledger/finance, NAV. |
| Observation/alert | `get_field_status` vernalization progress/satisfied/diagnosis with `enablingTool: get_field_status` (`observability.ts` :1036-1070), harvest window run days + `HARVEST_OUTSIDE_HORIZON` with `season --days 730` (:1080-1098), sprout risk with `manage_harvest` (:1100-1120), Fusarium/infection alerts (`observe-alerts.ts` :1275-1320), wet/silo notices. |
| Recovery action | Replant, Feekes-timed spray, drying/aeration, feed diversion, termination. |
| Buyer/disposal gate | `market-sale-paths.ts#settledLotPriceCents`; `elevator.ts#buildSettlementTicket`; straw income stamp `market-sale-paths.ts#STRAW_INCOME_POST_KEY`. |
| Ledger/NAV settlement | `postLedgerEntry`; harvest post `crop-completion-harvest.ts#postHarvestLedger` (:247-355); `computeNav`. |
| Exact source symbols | `catalog/data/crops/winter_wheat.json`; `phenology.ts#VERNALIZATION_REQUIRED_CHILLING_HOURS` (:134), `#stageForStandGdd` (:588-610), `#vernalizationProgress` (:979), `#vernalizationSatisfied` (:1001), `#effectiveGddForDay` (:1064); `run-config.ts#HARVEST_HORIZON_REQUIREMENTS` (:103), `#requiredHarvestHorizonDays` (:108). |
| Evidence class | source-verified; catalog committed-artifact. Runtime not re-probed. |

## Reachability notes

- Chill accrues every Night: 24 h below a 7 C soil temperature, else 15% of 24 h
  (`chill-photoperiod.ts#CHILLING_SOIL_TEMP_C`, `#WARM_NIGHT_CHILL_SHARE`,
  `#nightChillHoursForSoilTemp`). A warm autumn therefore delays but cannot
  permanently block vernalization.
- Harvest in year 2 is reachable only if the run horizon is 730. Planting is
  accepted in a 365-day run; the horizon is disclosed in the result, not
  refused.
- After the year-2 Jul 20 window, `absoluteDay` exceeds `endOrdinal` forever, so
  a mature stand can no longer be harvested and must be terminated.
- `terminate_crop` reaches the abandoned-stand state for free.
