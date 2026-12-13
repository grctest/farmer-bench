# Gate 02 — Immediate and stateful

The failure changes persisted moisture, temperature, grade, hold, contamination or quantity.

## Trace tuple

- **Public tool/action and schema**: intake/storage/collect actions.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler → engine mutation**: see table.
- **Scheduler/Night caller**: product's Night pass.
- **Persisted state**: see table.
- **Observation/alert**: derived.
- **Recovery action**: gate 07.
- **Buyer/disposal gate**: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]].
- **Ledger/NAV settlement**: [[src/farmbench/engine/scoring.ts#computeNav]].
- **Exact source symbol**: see table.
- **Evidence class**: source-verified.

## Assessment

| Failure | First persisted mutation | Writer |
|---|---|---|
| Wet grain | `moisturePct`, `wetHoldingHours`, `wetHoldingLimitHours`, `grainTemperatureC` | intake + [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]] |
| Warm milk / missed pickup | `tankTempC`, `pickupMisses`, `bulkTankUsedL` | [[src/farmbench/engine/dairy-operations.ts#dairyTankTick]] |
| Stale eggs | lot condition, `sourceHerdId`, contamination share | egg collection |
| Wet forage | curing moisture, `foragePriceFactor`, storage class | [[src/farmbench/engine/forage.ts#baleForage]] |
| Overheld produce | `storageQuality.storageLossPct`, graded shelf life | [[src/farmbench/engine/postharvest.ts#advancePostharvestNight]] |
| Uncooled flowers | cooler holding temperature, spoilage factor | [[src/farmbench/engine/infrastructure-assets.ts#flowerCoolerSpoilageFactor]] |
| Held honey | `honeyWithdrawalUntilTick`, lot hold | [[src/farmbench/engine/apiary-quality.ts#advanceHoneyStorage]] |
| Liened fish | pond id/grade on lot, lien flag | [[src/farmbench/engine/animal-enterprises.ts#fishPondStatus]] |

Every failure changes persisted state, not just a notice.

**Result: PASS.**
