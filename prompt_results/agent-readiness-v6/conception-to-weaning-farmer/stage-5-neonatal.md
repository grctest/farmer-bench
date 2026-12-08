# Stage 5 — Neonatal

Colostrum, minerals, shelter and neonatal mortality.

## Evidence matrix

| Gate | Evidence |
| --- | --- |
| Exposed | `give_colostrum` / `manage_livestock action=colostrum` / `give_colostrum` / `feed_colostrum` (foundation.ts#foundationToolEntries, registry-livestock-followups.ts#manageLivestockFollowups). |
| Reachable | Requires an open two-day colostrum window (`COLOSTRUM_WINDOW_DAYS = 2`, livestock-nutrition.ts:38, 363). |
| Executed | `giveColostrum` (nutrition.ts:431) caps calves by `newborns` and reserve, records missed calves (lines 458-475). |
| Effective | `colostrumMortalityInputs` (line 372) yields `neonatalCover`/`newbornShare`; consumed by the live tick at livestock-tick-helpers.ts:306 and livestock-tick.ts:1256. |
| Observable/recoverable | `colostrumStatus` exposed in herd status (registry-livestock-husbandry.ts:1557), observation (observe-alerts.ts:2762) and followups (registry-livestock-followups.ts:918). |
| Settled/durable | Reserve decreases, `calvesFed`/`calvesMissed` persist; year rollover resets (nutrition.ts:390-404). |
| Repeatable/economical | Multiple calves can be fed while the window is open. |

## Per-stage trace

- **Tool/schema:** `give_colostrum {herdId, litres?, calves?, litresPerCalf?}`.
- **Handler:** `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`,
  `#colostrumStatus`, `#colostrumMortalityInputs`, `#mineralBalancingDose`,
  `#assessCopperPoisoning`.
- **Engine mutation:** `colostrum.reserveL`, `calvesFed`, `calvesMissed`.
- **Scheduler/Night caller:** `advanceHerdForTick` mortality (livestock-tick-helpers.ts:424)
  plus the dam-disease neonatal leg (livestock-tick.ts:1256).
- **Persisted state/invariants:** herd colostrum seam; `assertLivestock`.
- **Observation/alert:** colostrum status; copper withdrawal alerts.
- **Ledger/NAV:** none - colostrum is a herd reserve with no cash posting and no
  NAV valuation (no scoring/valuation caller references it; the missing cost leg
  is CN-D in the colostrum-neonatal report).
- **Source symbol:** `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS`,
  `#colostrumStatus`, `#giveColostrum`, `#colostrumMortalityInputs`.
- **Evidence class:** source-verified.

## Notes

`recordHerdBirth` derives `newborns` from litres of colostrum banked at birth
(`birthGain * COLOSTRUM_LITRES_PER_CALF`), so newborns equals the litter that
arrived; this is consistent, not a double count. The live neonatal mortality
path is `dailyMortality` fed by `colostrumMortalityInputs`.
