# Gate 3 — Progressive and bounded

Verdict: **Pass** for litter and floor-egg clamps.

| Trace field | Value |
|---|---|
| Handler | `species-husbandry.ts#advanceSpeciesChoresNight` (:928); `poultry.ts#floorEggDegradationFor` (:553), `#collectableEggUnits` (:622), `#broodinessSuppressionFor` (:595). |
| Engine mutation | litter `decayed = max(0, litter - LITTER_DECAY_PER_NIGHT)` (:953); health debit below `LOW_LITTER_PCT` (:958-959); brooder out-of-band debit (:972-977). |
| Bounds | broken ≤ `FLOOR_EGG_MAX_BROKEN_PCT` 60, contamination ≤ 50, `lossPct` union (:583-586); `collectableEggUnits` never rounds up and never exceeds accrual (:626-632); broodiness capped at `BROODINESS_MAX_SUPPRESSION` 0.5 (:611-614). |
| Integer settlement | product units floored; egg lot quantity is integer units, value `dozens * EGG_CENTS_PER_DOZEN` (:424). |
| Evidence class | **source-verified**. |

Note: floor-egg degradation is evaluated at a **constant** coop temperature
`FLOOR_EGG_COOP_TEMP_C = 20` (:70, passed at :874), so the warm-weather acceleration
term is not driven by actual herd/brooder temperature (see findings).
