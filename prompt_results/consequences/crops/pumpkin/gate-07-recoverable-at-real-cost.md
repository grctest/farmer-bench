# Gate 7 — Recoverable at real cost

Verdict: **Partially functional**.

Replanting, frost-override harvest, re-cooling, sorting and paid disposal are reachable and charge cash or carry residual damage. Free full-value restoration is not offered by those paths; however, `process_harvest_lot` can improve a rotted lot's price for the cost of wash-pack labour (a laundering recovery, F-01), and `hold_produce` re-cooling is cost-free (F-16).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field` (replant after `terminate_crop`), `harvest_field` with `frostOverride`, `hold_produce`, `process_harvest_lot`, `dispose_expired_finished_good`, `manage_harvest` custom crew. |
| Handler | `createPlantingWorkOrder`; `harvestFrostOutcome`; `hold_produce`; `processHarvestLot`; `disposeRefusedLot` / refused-lot disposal. |
| Engine mutation | Replant consumes seed and posts `seed`/`cash`; frost override prices `frostQualityRisk`; `processHarvestLot` charges labour + energy, trims `trimLossPct`, writes a `-GRADED` lot with a 7-day life; disposal posts `losses`/`cash`. |
| Scheduler / Night caller | Replant is a plant order; `hold_produce` changes are consumed at the next Night pass. |
| Persisted state | New `cropStand`; graded lot with `gradedAtYearIndex`/`gradedShelfLifeDays`; `storageQuality` re-stamped. |
| Observation / alert | `get_postharvest_status` reports remaining capacity and graded-lot age; `get_storage_status` reports holding window. |
| Recovery action | Replant, frost-override harvest, re-cool, sort, dispose. |
| Buyer / disposal gate | Refused lot disposal is `LOT_DISPOSAL_COST_CENTS` (2,500c floor), capped 50,000c. |
| Ledger / NAV settlement | Replant: `seed`/`cash`; process: `labor`+`energy`/`cash`; disposal: `losses`/`cash`. Graded lot value may exceed the raw rotted value until sale (F-01). |
| Source symbols and evidence class | `engine/postharvest.ts#processHarvestLot`, `#postharvestProduceGrade`; `engine/food-safety.ts#refusedLotDisposal`, `#disposeRefusedLot`; `engine/crop-completion-harvest.ts`; `tools/registry/storage.ts#hold_produce` (source-verified). |

## Boundedness

- **Replant:** seed and fuel are charged again; `plantingFitness` is priced from the new date; no refund of the failed stand.
- **Process:** a second pass is refused (`ALREADY_GRADED`), so the shelf-life reset cannot compound; but the first pass can improve a rotted lot's grade (F-01).
- **Re-cool:** records new settings; `storedYearIndex/storedDay` is not reset if already set, so re-warming cannot restore prior loss.
- **Disposal:** once per lot (`refused-lot-disposal:<lotId>` key).

**Verdict: Partially functional.**
