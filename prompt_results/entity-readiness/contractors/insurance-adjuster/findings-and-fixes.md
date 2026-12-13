# Insurance adjuster - findings and fixes

Severity: Critical / High / Medium / Low. All findings are source-verified; none is runtime-probed. Fixes are proposals; no source was modified.

## INS-01 (High) - Indemnity averages actual yield over all planted acres, insured or not

Evidence:
- `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy:383-411` sums harvested bushels and planted acres for the crop from `harvestLog` plus every field stand, then computes `actualBuPerAcre = harvestedBu / plantedAcres`.
- `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight:147-163` repeats the same aggregation before calling the policy indemnity.

Impact: the guaranteed yield is compared with an average diluted by uninsured acres. Planting extra low-yielding (or failed) uninsured acres of the same crop lowers the average and raises `shortfall`, and the shortfall is then multiplied by `policy.insuredAcres`. That is an economically exploitable over-payment: the farm is indemnified for losses on acres it never insured. The fraud audit (`insuredAcres > plantedAcres * 1.05`) does not catch it because planted acres are higher, not lower.

Fix: compute production on the insured unit only - e.g. allocate harvested bushels to the policy's `fields`/insured acres, or cap the paid acres at `min(policy.insuredAcres, plantedAcres)` and use per-acre yield over the insured unit. Keep one authority (`indemnityCentsFromPolicy`) and have the Night pass call it rather than duplicate the loop.

Regression scenarios:
- Positive: insured 100 acres, plant 100 insured + 100 uninsured failed acres -> indemnity equals the shortfall measured on the 100 insured acres, not on the 200-acre average.
- Negative: all planted acres are insured -> current and fixed formulas agree.

## INS-02 (Medium) - Denial is recorded only at day-365 settlement while the appeal window runs from the loss day

Evidence:
- `src/farmbench/engine/insurance-engine.ts#INSURANCE_APPEAL_POLICY:170-187` sets `windowDays: 60`, `windowStarts: 'loss_day'`.
- `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision:842-844` computes `deadlineDay = lossDay + windowDays`.
- `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight:308-355` is the only caller that writes the authoritative denial (`claimDenialNotice`) and it runs only on day 365.

Impact: a loss reported near the end of the season is denied on day 365, but its 60-day window may already have closed (loss day < 305). The appeal then always returns `late`, so the documented remedy is unreachable by construction. The comment on `claimDenialNotice` says denials must be observable during interactive phases for exactly this reason.

Fix: write the denial notice when the blocking condition becomes known (at claim report or on the next tick after documents/late notice are final), or anchor the window at `max(lossDay, denialDay)` and publish both dates in the status readout.

Regression scenarios:
- Positive: loss on day 340, denied on day 365 -> appeal on day 370 is accepted (not `late`).
- Negative: loss on day 100, appeal on day 200 -> still `late`.

## INS-03 (Medium) - Enrollment gate and coverage-voiding filing use different sales-closing days

Evidence:
- `src/farmbench/tools/registry/insurance.ts:333-343` refuses enrollment only after `RMA_INSURANCE_DEADLINES.salesClosingDay` (74 in `calibrated-finance.ts:216-225`).
- `src/farmbench/engine/compliance-system.ts:64-72` requires the `insurance_sales_closing` filing on day 15 with `missedOutcome: 'coverage_reduced_or_voided'`.
- `src/farmbench/engine/insurance-engine.ts#coverageVoidForFilings:1208-1227` withholds indemnity when that filing is missing or late.

Impact: an agent can legally enroll on day 50 and pay premium, yet the coverage is already void at settlement. Nothing in the enrollment response warns of this; the failure appears only at day 365.

Fix: refuse enrollment after the day-15 filing deadline (or warn with the filing id and enabling tool in the response). Keep one sales-closing authority or publish both dates explicitly in `get_insurance_status`.

Regression scenarios:
- Positive: enroll on day 50 without the day-15 filing -> refusal/warning naming `insurance_sales_closing`.
- Negative: enroll on day 10 and file on time -> policy settles normally.

## INS-04 (Medium) - A total loss with no stand and no harvest record is treated as "nothing planted"

Evidence: `src/farmbench/engine/finance/insurance-night.ts:164-190`: when `plantedAcres <= 0 && policy.insuredAcres > 0`, the policy is settled at zero with an `INSURANCE_FRAUD` notice ("No acres planted"). `plantedAcres` counts only current stands plus harvest-log acres.

Impact: a crop that was planted, destroyed and cleared (failed stand removed, nothing harvested) settles as fraud, not as a loss. The agent gets zero indemnity and a fraud label with no appeal path for this branch (no denial notice is written for the fraud-zero branch, so `findInsuranceClaimDenial` cannot find a denial).

Fix: use planting records / claim fields to distinguish "never planted" from "planted and lost"; only apply the fraud branch when there is no planting history, and otherwise settle the measured loss (or record an appealable denial).

Regression scenarios:
- Positive: plant, remove the failed stand, no harvest -> indemnity is paid or an appealable denial is recorded.
- Negative: enroll and never plant -> zero indemnity with the fraud notice.

## INS-05 (Medium) - The 7-day adjuster hold can expire after day 365

Evidence: `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice:1137` sets `adjusterHoldUntilDay = reportedDay + 7`; the invariant explicitly allows up to 372 (`state/invariants-insurance.ts`, adjuster hold check). `cropClaimReadiness:1179-1184` refuses while `day < adjusterHoldUntilDay`, and settlement only runs on day 365.

Impact: a claim reported after day 358 can never clear in the same season, so it is always denied with `adjuster_hold` even when timely and documented. The status shows the hold day, but there is no in-run path to satisfy it.

Fix: either refuse a report whose hold cannot clear before day 365 with a specific code, or treat a hold ending after year-end as cleared at the day-365 settlement (hold is a waiting period, not a hard cap).

Regression scenarios:
- Positive: report on day 360 with complete documents -> settled at day 365.
- Negative: report on day 300 -> hold clears day 307 and normal readiness applies.

## INS-06 (Low) - Late-notice outcome is named two ways

Evidence: `registry/insurance.ts:657-669` returns the tool code `INSURANCE_CLAIM_LATE`; `insurance-night.ts` blocks with notice `INSURANCE_CLAIM_BLOCKED` and readiness reason `late_notice`.

Impact: an agent matching on the code sees two vocabularies for one condition.

Fix: use one code (e.g. `INSURANCE_CLAIM_LATE` with `reason: 'late_notice'`) in both the tool and the notice, or map the notice code in the observation.

Regression scenarios:
- Positive: a late report produces the same code at the tool and in the notice.
- Negative: a timely claim keeps `INSURANCE_CLAIM_FILED`.

## INS-07 (Low) - Standing is explicitly neutral

Evidence: `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:81` (`standingNeutral: true`). No reputation or standing key is read or written by the insurance tools.

Impact: none functionally, but the prompt asks to flag it: the adjuster relationship is standing-neutral by design. A denial or appeal changes no band. That is honest and preferred to a cosmetic effect.

Fix: none required; keep the neutral flag in the status readout. If a future effect is added, it must have a live caller and a persisted band.

Regression scenarios:
- Positive: an accepted appeal does not silently change an unrelated buyer band.
- Negative: if a standing effect is later documented, a denial must move exactly that persisted band.

## INS-08 (Low) - The named adjuster is a static display descriptor

Evidence: `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE:71-94`; only caller is `registry/observe.ts:1253`.

Impact: the identity exists, but there is no adjuster state, capacity band or response deadline enforced from `responseBandDays` (1-7). The 7-day hold is a separate constant (`CROP_ADJUSTER_HOLD_DAYS`), so the published response band and the actual hold can drift.

Fix: derive the hold from `responseBandDays.max` (or publish both and explain), and keep the descriptor as the single identity authority.

Regression scenarios:
- Positive: change the catalog response band -> the hold or its documentation changes with it.
- Negative: a policy claim cannot bypass the hold by naming an adjuster.
