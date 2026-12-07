# Stage 9 - NAV, write-down and scoring

Verdict: **fully functional** for NAV posting; one Low economic asymmetry.

## Evidence matrix

| Element | Surface / symbol | Evidence | Result |
| --- | --- | --- | --- |
| NAV pricer | `infrastructureAssetNavValueCents` = basis*condition - failed repairCost - scoring-nav-helpers.ts:35-48 | source-verified | pass |
| Single aggregator | `computeNav` includes it in the structures bucket - scoring.ts:582-590 | source-verified | pass |
| Named sub-bucket | `infrastructureAssetNavCents` in published sums - scoring.ts:646,745 | source-verified | pass |
| Status delegation | `infrastructureAssetNavCents` -> pricer - infrastructure-service.ts:353-359 | source-verified | pass |
| Registration offsets cash | tool posts structures debit / cash credit - infrastructure.ts:145-168 | source-verified | pass |
| Failure write-down once | `failed ? repairCostCents : 0` per asset - scoring-nav-helpers.ts:40 | source-verified | pass |
| Restored on repair | condition 100 + failed false - infrastructure-assets.ts:976-982 | source-verified | pass |
| Weather write-down | same `conditionPct` basis read by NAV - infrastructure-assets.ts:1321-1329 | source-verified | pass |
| FAILED_BIN_SPOILAGE_STEP | =0.25, only storage kinds reach sale side - infrastructure-assets.ts:1157,1172-1200 | source-verified | n/a for field entrance |

## Trace

Registering a field entrance costs 100_000c cash and adds 100_000c to the structures NAV
bucket, so net worth is unchanged at registration. Condition scales the basis
and a failed asset subtracts its repair cost, so a Night failure or storm moves
NAV exactly once; repair restores both. The spoilable-storage multiplier does
not apply to field entrance. `computeNav` is the single aggregator; no second pricer is
loaded.

## Notes

- Repairing a failed asset can raise net worth by more than the cash spent (the
  failure penalty is condition loss **plus** repair cost, while repair costs one
  repair cost). It needs a failure to trigger and is not repeatable on demand.
  See F-FIELD-ENTRANCE-6.
