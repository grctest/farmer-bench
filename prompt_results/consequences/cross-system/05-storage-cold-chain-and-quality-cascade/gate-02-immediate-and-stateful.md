# Gate 02 — Immediate and stateful

Gate 2 requires that the first material effect changes persisted moisture, temperature, grade, hold, contamination or quantity.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Wet grain stamp | Wet intake stamps wet hours and moisture on the lot | `src/farmbench/engine/bin-entry.ts#wetHoldingHours` |
| Moisture truth | Moisture pct persists on the inventory lot | `src/farmbench/engine/state/storage-state.ts#InventoryLotState.moisturePct` |
| Milk tank state | Tank temperature and pickup misses persist | `src/farmbench/engine/dairy-operations.ts#dairyTankTick` |
| Tank threshold | Safe max temperature constant gates warm milk | `src/farmbench/engine/dairy-operations.ts#TANK_TEMP_SAFE_MAX_C` |
| Honey hold | Hold-until tick stamps the honey lot | `src/farmbench/engine/food-safety.ts#honeyLotHoldUntilTick` |
| Forage lot | Curing moisture and storage class stamp the bale | `src/farmbench/engine/forage.ts#baleForage` |
| Produce grade | Postharvest grade stamps the harvested lot | `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` |
| Fish grade | Pond status derives the fish grade | `src/farmbench/engine/animal-enterprises.ts#fishGrade` |
| Hold active | Hold flag readable by every gate | `src/farmbench/engine/food-safety.ts#lotHoldActive` |
| Unsound set | Unsound grade set defines refusal membership | `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES` |

Verdict: Pass

Evidence class: source-verified
