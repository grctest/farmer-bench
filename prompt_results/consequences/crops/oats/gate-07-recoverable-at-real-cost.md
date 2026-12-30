# Gate 7 — Recoverable at real cost

Verdict: **Functional.** Replant, scouting/spray, drying, aeration, bin prep,
termination and disposal are reachable, bounded and charged once; recovery
leaves residual damage where the model says it should.

Run identity: seed `1`, ruleset `standard`, canonical opening (`F-001`, 40 ac,
two zones), observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon.
Evidence `source-verified`.

## Trace tuple

| Field | Chain |
|---|---|
| Public tool/action and schema | `plant_field {replant:true}`, `scout_field`, `spray_field`, `fertilise_field`, `irrigate_field`, `manage_storage` (`aerate`, `dry_batch`, `prep_bin`, `bait`), `store_grain`, `terminate_crop`, `harvest_field`, `donate` (disposal). |
| Registration and availability predicate | `plant_field` `*`; `spray_field`/`fertilise_field`/`manage_storage`/`store_grain` `M/A/E`. |
| Handler | `createPlantingWorkOrder` → replant branch (`REPLANT_REQUIRED` + `replantEconomics` advice; `replant:true` books new seed); `createZonedPlantingWorkOrder` → `replantZone`; `storageToolEntries`; `fieldWorkToolEntries`. |
| Engine mutation | Replant: consumes new seed at 2.5 bu/ac (`seedUnits`), resets the stand, charges seed expense; `applyCropNutrientUptake` for fertiliser; `spray` effects apply label/PHI/REI; `manage_storage` drying shrink + `dryingFeePaidCents`, aeration fan cost before state change (refuses if `cashCents < fanCostCents`); `terminate_crop` frees the field. |
| Scheduler / Night caller | `scheduler/index.ts` posts seed expense on dispatch; `market-system.ts` Night storage. |
| Persisted state | `cropStand` replaced, `field.cropStand` stage reset, `workOrders[].effectData` (`replant:true`, new `seedUnits`, `seedSettled`), `inventory` lot moisture/grade/value, `ledger`, `finance.cashCents`, `structure` prep timestamps, `field.wetHoldingHours` cleared by `clearWetClockIfDry`. |
| Observation / alert | `get_replant_advice` (recommendation `replant`/`hold`/`abandon`, `netBenefitCentsPerAcre`), `crop:replant`, `storageAerationAlerts`, `WET_HOLDING_LIMIT`, `get_storage_status`. |
| Recovery action | `plant_field {replant:true}`; `spray_field`; `manage_storage action=dry_batch|aerate|prep_bin`; `harvest_field`; `terminate_crop`; `donate` for refused lots. |
| Buyer / disposal gate | Refused lots route to `refusedSaleDisposal` / `donate` (gate 8). |
| Ledger / NAV settlement | Seed expense once per order (`seedSettled` guard in scheduler and `markPlantingSeedSettled`); drying fee/shrink recovered via the `drying`/`inventory` ledger; aeration fan cost `utilities`/`cash`; replant leaves residual `cropStand.plantingFitness` and `field.fieldHistory`. |
| Exact source symbol | `registry-work-order-planting.ts#replantAssumptionsFor`; `timing-curves.ts#replantEconomics`, `#replantTriggered`; `crop-zones.ts#replantZone`, `#canReplantZone`; `drying.ts#estimateDrying`, `#clearWetClockIfDry`; `storage.ts` (aerate/dry_batch handlers); `ledger.ts#postLedgerEntry`. |
| Evidence class | `source-verified`. |

## Cost / boundedness receipts

- **Replant:** `replantEconomics` decides `replant|hold|abandon`; the actual
  replant is `plant_field {replant:true}` and re-consumes `seedUnits =
  2.5 × bookedAcres` bu (32 lb/bu basis), posts the seed expense once (order
  `seedSettled` flag + `inputMarketSeedConsumption.workOrderIds` idempotency).
  `canReplantZone` refuses with `NO_REPLANT_WINDOW` when remaining GDD cannot
  finish the crop.
- **Spray:** `sprayLegalContextWithBuffer` enforces REI, PHI, plant-back and
  buffer; chemical is consumed once; resistant/over-threshold refusals come from
  `scout_field` state.
- **Drying:** `estimateDrying` shrink + `dryingCostCents` (rate per point) +
  fuel; posts once per lot operation and restarts the storage-quality clock.
- **Aeration / bin prep:** fan cost = `airflowHours × AERATION_FAN_COST_CENTS_PER_HOUR`,
  returns `INSUFFICIENT_FUNDS` if cash is short; `prep_bin` cuts spoilable loss
  via `binPrepSpoilageMultiplier` but does not erase the lot's history.
- **Disposal:** refused lots get `refusedSaleDisposal` / `donate`; never a
  free re-grade.

## Residual damage

- Replanted stand keeps `plantingFitness`/`seedQuality` penalties from date,
  seed-lot quality and (whole-field path) frost failed-stand risk; `cropStand`
  records the new stand.
- Drying removes moisture but a `heat_damaged` grade or `heatDamageShare`
  persists (dry-bean seam) and grade after drying is US No. 2 for oats (F4).
- Aeration does not increase `quantity`; it only moves moisture toward
  equilibrium; a rewetting equilibrium is refused.
