# Gate 8 — Valued and refused correctly

Verdict: **Partial** (lot grade and sale-side multipliers source-verified; buyer-refusal helper cited but not re-read).

| Trace field | Value |
|---|---|
| Settled grade at collection | `eggChoreGrade` (species-husbandry.ts:90): shell <80 → `B`, else `free-range A` for range housing or `A` (:106-113). It is **module-private**, not exported. |
| Contamination | floor contamination → lot `grade:'contaminated'`, `quarantined:true`, `hazardAssay:'contaminated'` (:426-431). |
| Cold chain | lot grade steps to `B`/`C` on warm or stale storage (:1033-1063). |
| Sale multipliers | `registry-livestock-sales.ts#eggShellQualityMultiplier` (:225) takes `min` of live flock shell and settled lot shell grades; `#eggHousingPremiumMultiplier` (:284) reads persisted housing; `#eggLotShellMultiplier` (:218) is the private lot-grade ladder. All are now read and consume persisted state. |
| Buyer refusal | `food-safety.ts#lotConsumptionBlock`, `#UNSOUND_LOT_GRADES` cited; not re-read. |
| Spent-hen outlet | `send_to_processing` pays layers at the `spent-hens` per-head rate (`lat.md/livestock-systems.md:101`). **committed-artifact** |
| Evidence class | **source-verified** for lot grade/contamination/cold chain and sale multipliers; **committed-artifact** for the spent-hen outlet. |

Warm-storage detection reads `lot.storageQuality.holdingTempC`, defaulting to the safe
temperature when absent (:1031): a lot with no stamped holding temperature can never be
flagged warm (see findings).
