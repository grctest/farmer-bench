# Stage 1 - Feeder identity

Goal: `buyLivestock` stamps a valid feeder age and `FEEDLOT_PURCHASE_WEIGHT_KG` sets opening weight; no invalid birth year or invented heavy animal.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `buy_livestock` in the livestock domain | committed-artifact |
| Reachable | pass | species `feedlot` accepted; housing cap 60 (`HERD_HOUSING_CAPS`) | source-verified (`livestock-constants.ts:51-53`) |
| Executed | pass | purchase stamps an age and the 380 kg opening weight | committed-artifact |
| Effective | pass | species normalization through `normalizeCalibratedSpeciesId` | committed-artifact |
| Observable / recoverable | pass | herd status shows age/weight/phase | committed-artifact |
| Settled / durable | pass | head/value purchase posts once | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`; `src/farmbench/engine/livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG`; `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`.

## Findings

None (the prior invalid birth-year/weight default is resolved per the prompt).
