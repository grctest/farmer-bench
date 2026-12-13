# Stage 2 - What it actually does versus what it only records

Verdict: **Functional.** A claim report mutates the policy and settlement consumes the persisted claim, paying or denying with a recorded reason.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Reporting records loss day, report day, notice met, hold, document status | `insurance-engine.ts#reportCropLossNotice:1095-1141` | source-verified |
| Readiness consumes the persisted policy fields | `insurance-engine.ts#cropClaimReadiness:1160-1186` | source-verified |
| Year-end settlement pays or denies | `finance/insurance-night.ts#insuranceSettlementNight:131-380` | source-verified |
| Indemnity derived from policy terms and state yields | `insurance-engine.ts#indemnityCentsFromPolicy:383-411` | source-verified |
| Blocked claims write a denial notice | `insurance-night.ts#claimDenialNotice:25-60`, `:308-355` | source-verified |
| Prevented planting settles through Night | `insurance-engine.ts#settleDuePreventedPlanting:681-827`; `lending-night.ts#settlementSweepsNight:117` | source-verified |
| Non-crop claim pays immediately with a settled key | `registry/insurance.ts:1519-1681`; `non-crop-insurance.ts#nonCropSettledClaimKey` | source-verified |
| Non-crop premium is posted on the renewal day | `non-crop-insurance.ts#settleDueNonCropPremiums`; `lending-night.ts:117` | source-verified |
| A premium paid with an unprocessed claim is not silently dropped | settlement writes either indemnity or a block notice (`insurance-night.ts:308-355`); fraud branches also write notices (`:164-260`) | source-verified |

## Trace

`report_crop_loss` -> `reportCropLossNotice` -> persisted policy claim fields -> Night day 365 -> `cropClaimReadiness` -> `indemnityCentsFromPolicy` -> `applyEffects` ledger post or denial notice. `claim_prevented_planting` -> scheduled item + funds markers -> `settleDuePreventedPlanting` -> other-income post.

## Notes

- The settlement loop is the real outcome; the report is not merely a record.
- The fraud-zero and total-loss branches are the exception where a real loss can be denied as fraud (INS-04).
