# Gate 3 - Progressive and bounded

Decay, write-down, spoilage, reserve draw, outage and debt must worsen under
explicit clamps and integer settlement.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Repeated storms/floods (engine), prolonged `report_grid_outage` (1..30, `extend`), unserviced tank (Night), repeated greenhouse fault nights, repeated `store_grain` into a failed bin. [source-verified] |
| Registration/availability predicate | `reportGridOutage` refuses non-integer, <1 or >30 days with `VALIDATION_ERROR` and refuses a second report while out unless `extend` (`ALREADY_OUT`). [source-verified] |
| Handler | `operations.ts` outage handler; `infrastructure.ts`; Night passes. [source-verified] |
| Engine mutation | `applyStructureWeatherDamage` damage per event = `round(min(40, severity*40))`; `applyFloodAssetExposure` = `round(min(15, severity*15))` plus `floodRunoffExposureBonusPct` capped at 10; `accumulatedStormDamagePct` caps the stamp at actual lost condition; `structuresWearNight` -0.5 every 30 days (6 points/year); `advancePowerNight` decrements at most 30 nights and burns `max(1, ceil(min(burn, fuelL)))`; `tankLeakLossLitres` capped at 80 L (condition 0); `fuelTankLeakLitres` capped at 2 L/tick; storage explosion condition loss 5..25, lot share <= 10%, liability 25,000c; bale spread 5 points + 10,000c; greenhouse fault 7 days, residual 1,500c. [source-verified] |
| Scheduler/Night caller | As gate 2. [source-verified] |
| Persisted state | Condition clamped 0..100 by `applyStructureConditionWrite` and re-checked by `invariants-extra.ts#assertConditions` (0..100). Power bounded by `MAX_OUTAGE_DAYS` and `assertPowerSeam`. [source-verified] |
| Observation/alert | Repeated `STRUCTURE_STORM_DAMAGE` notices per event; reserve and exhaust alerts; greenhouse fault alert. [source-verified] |
| Recovery action | Repair/protect/refuel/service between events. [source-verified] |
| Buyer/disposal gate | Lower condition lowers the sale quote. [source-verified] |
| Ledger/NAV settlement | Every money amount is integer cents (`postLedgerEntry` rejects unbalanced entries); leak and energy settlements are once-keyed. [source-verified] |
| Exact source symbol | `src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT`, `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `#accumulatedStormDamagePct`; `power-system.ts#MAX_OUTAGE_DAYS`; `machinery.ts#FUEL_TANK_LEAK_MAX_L_PER_TICK`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PASS.**

Bounds are explicit and integer. Repeated storm exposure compounds condition
loss until the structure reaches 0 (each event capped at 40). The one
"progressive" defect is inside F-12-01: between condition 40 and 50 the tank
draws but bills nothing, and below 40 the bill grows by 2 L per condition point
while the draw grows by only 0.02 L per point - two curves, not one bounded
curve.
