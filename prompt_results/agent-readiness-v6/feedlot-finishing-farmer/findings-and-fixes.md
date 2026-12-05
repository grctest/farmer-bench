# 103 — Findings and fixes

Ranked Critical > High > Medium > Low. Evidence: source-verified unless noted. Runtime not re-probed.

## F103-01 (High) — Feedlot finishing herd has a live breeding/weaning branch and can mint a weaned premium

- **Evidence:** `breedable('feedlot')==='cow'` (`src/farmbench/engine/advanced-reproduction.ts:124-134`); `breedingSpeciesForHerd('feedlot')==='cow'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1553-1568`); `herdBreedingSpecies('feedlot')==='cow'` (`src/farmbench/engine/livestock-breeding.ts:372-387`). `breedLivestock` only rejects null species (`registry-livestock-husbandry.ts:227-239`). Night gestation adds head for any bred herd (`livestock-tick.ts:775-789` → `livestock-breeding.ts:239-322`), no feedlot exclusion. Immediate in-season route: `weanFollowup` (`registry-livestock-followups.ts:1336-1395`) accepts feedlot at purchase (age≥180, weight≥87.5kg), accumulates `weanedHead` with no cumulative cap and no head write-off; NAV premium bucket is uncapped (`scoring.ts:595-600`). No `FEEDLOT_NOT_BREEDABLE` guard exists.
- **Impact:** narrow strategy premise ("no breeding or calving branch") is false; an agent can breed (multi-year) or wean-mint premium (same season) instead of finishing, inflating NAV and sale proceeds.
- **Exact fix:**
  1. `advanced-reproduction.ts#breedable`: remove `'feedlot'` from the cow branch (return null).
  2. `registry-livestock-sales.ts#breedingSpeciesForHerd` and `livestock-breeding.ts#herdBreedingSpecies`: remove `case 'feedlot'` (return null). Add exported guard constant `FEEDLOT_NOT_BREEDABLE` used by `breedLivestock`/`scheduleSyncProtocol`/`transferEmbryo` to return that code for feedlot herds.
  3. `registry-livestock-followups.ts#weanFollowup`: reject `speciesId==='feedlot'` with `FEEDLOT_NOT_BREEDABLE`; cap cumulative `weanedHead ≤ herd.head` for all species; clear/decrement `weanedHead` when premium is sold (`registry-livestock-sales.ts:1187-1201`).
  4. `scoring.ts` raw sums: cap premium at `min(weanedHead, head)` per herd (mirror sale gate :421-431).
- **Proposed regression (+):** buy feedlot → feed to ≥450d age in a multi-year fixture → `breed` returns `FEEDLOT_NOT_BREEDABLE`, `schedule_sync_protocol`/`transfer_embryo` refuse, Night adds no head; `wean` refuses; NAV premium bucket = 0.
- **Proposed regression (−):** beef_cow_calf herd at wean age/weight → `wean` succeeds once, second identical call does not increase `weanedHead`/NAV premium; sale clears premium so a repeat sale pays it once.

## F103-02 (Low) — Weight-varying FCR is a readout, not the tick gain authority

- **Evidence:** tick gain uses flat ratio (`livestock-tick.ts:1478-1483` → `calibrated-livestock.ts:52-57` FCR 6; `feedConversionGainKg` `livestock-breeding.ts:171-190`) capped by `dailyGainCeilingKg`. `feedConversionAtWeight` (`livestock-growth.ts:194-205`) callers are readouts/pricing only (`animal-care.ts:1295`, `markets.ts:1379`, `registry-livestock-depth.ts:609`).
- **Impact:** published cohort FCR (≈6.2→7.2 across finishing) does not price liveweight gain; agent forecasts from `cohortStatus` drift from tick reality. Poor ration still reduces gain (stage 3), so not a dead loop.
- **Exact fix:** in `livestock-tick.ts#advanceHerdForTick`, pass `feedConversionAtWeight(herd.speciesId, startingWeightKg)` as the conversion ratio when defined (fallback to calibrated baseline), or change `cohortStatus` (`livestock-health.ts`) to publish the flat tick ratio. Pick one authority and update the other surface.
- **Proposed regression (+):** feedlot at 380kg vs 600kg, same feed/ration: tick gain per kg feed differs by the weight-varying ratio; `cohortStatus.feedConversionRatio` equals the tick ratio used.
- **Proposed regression (−):** unknown species / zero weight: tick falls back to baseline ratio, no Infinity/NaN gain; guard paths unchanged.

## Resolved — not re-reported

Feeder purchase weight/age (`FEEDLOT_PURCHASE_WEIGHT_KG=380`, age floor 180), single `livestockSaleGate` across outlets, `removeHeadAndValue` book-value cap, `procedureAdjustedSaleCents` single pricing seam — all re-verified in stages 1/4.
