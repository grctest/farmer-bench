# Stage 9 - Crops, livestock and storage interaction

Verdict: **Fully functional** (source-verified).

## Claim under test

Greenhouse output is transplants and high-value produce. `scoutGreenhouse` produces real pest/disease observations; `releaseGreenhouseBeneficials` changes persisted pest pressure; `greenhouseDiseaseFactor` reduces grade or quantity at harvest. `storageCapacityAvailable`/`binEntryAllowed` gate produce sent to storage; transplants moved to a field become real field stands rather than duplicated lots; postharvest and direct channels pay the same graded truth.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Scouting | `scoutGreenhouse` 527-570 writes `stickyCount` and stamp; `greenhouseAlerts` raises pest/humidity/scout alerts | source-verified |
| Beneficials persisted | `releaseGreenhouseBeneficials` 571-608 writes release records with expiry; `activeGreenhouseBeneficialReleases` filters; disease factor reads the count | source-verified |
| Disease at harvest | `greenhouseSettlementDiseaseFactor` is a multiplier in the agronomy yield/loss math (`agronomy.ts` 1694-1701), and `protectedYieldFactor` multiplies yield (1798) | source-verified |
| Produce storage | Any harvested produce lot sent to a bin passes `store_grain`/`store_root_crop` capacity and profile gates; `binEntryAllowed` gates human entry only | source-verified |
| Transplants | `src/farmengine/transplants.ts` batches are consumed when planted; the field stand is created by the planting work order, not a second lot | source-verified |
| Sale channels | Postharvest lines and direct sale read the persisted lot grade through `settledLotPriceCents` | source-verified |

## Notes

- The disease factor is applied to yield at settlement, not only displayed.
- Beneficial releases expire after 28 days, so the protection is durable only while active.
- No runtime harvest was probed.
