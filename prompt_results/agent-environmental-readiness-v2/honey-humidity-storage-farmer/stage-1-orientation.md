# Stage 1 — Orientation (honey-humidity-storage)

**Intent.** See honey grade, storage conditions and residue holds before acting (`lat.md/livestock.md#Apiary`, `lat.md/enterprise-economics.md#Apiary quality`).

**Source-verified.** `get_apiary_quality` → `tools/registry/foundation.ts#apiaryQuality:563` returns `honeyGrade` (from persisted `honeyMoisturePct`/`honeyFloralPurityPct` or stored `honeyGrade`), `buyerStanding`, `extraction` labour, `honeyWithdrawalUntilTick`/`honeyWithdrawalActive`, `winterRisk`, `geographyBasis`. The richer `engine/observe.ts#ApiaryObservation:948` carries `storedGrade`, `storageLossPct`, `storageTempC`, `storageHumidityPct`, `smokeTaintPct` and `miteDynamics`; `buildObservation:2280` publishes it. `get_bee_treatment_guard` is registered (`tools/livestock/bees.ts:23`) and warns of withdrawal (`bees.ts:813-823` alerts). Residue holds are observable through `honeyTradeBlocked` codes and `get_food_safety_status`.

**Finding (Medium).** The food-safety honey readout at `observe.ts:533-546` casts the apiary entry to `{moisturePct, floralPurityPct, smokeTaintPct}` with defaults 18/90/0; the real fields are `honeyMoisturePct`/`honeyFloralPurityPct` (`bees.ts:197-198`). Grade shown there is a default, not the stored grade.

**Finding (Low).** `apiaryQuality` omits storage fields entirely, so an agent solely using `get_apiary_quality` cannot see humidity/temperature/loss. **Fix:** add `storedGrade`, `storageLossPct`, `storageTempC/HumidityPct` to `apiaryQuality`.

**Verdict:** perception exists, but split across tools with one stale-field defect; no blocker to acting.
