# Stage 4 — Claim

Gate: `claimNoticeMet` + `coinsurancePayoutCents` compute one payout with
underinsurance applied, from persisted policy state and loss. Verdict: **PARTIAL**
(maths and once-only settlement are live; notice day is caller-trusted — INS-01).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | `claim_non_crop_loss` (`insurance.ts:1147`); args `policyId, lossDay, reportedDay, lossCents?, incidentId?, eventId?` — `reportedDay` is validated then ignored (`reportedDay = currentDay`, `:1221`) |
| Registration / availability | Registry-visible; handler gates on policy existence, day sanity (loss not future, report not past/future) |
| Handler | `insurance.ts:1264` `claimNoticeMet(lossDay, reportedDay, CLAIM_NOTICE_DAYS)` where `lossDay = numberArg(input,'lossDay',currentDay)` (`:1166`) — **caller-supplied**; `claimPayoutCents` (`:1282`) with persisted carried/required/deductible/sumInsured |
| Engine mutation | `coinsurancePayoutCents` (`non-crop-insurance.ts:35`): `min(round(loss*min(1,carried/required)), maxRecovery)`; `deductiblePayoutCents` subtracts deductible; `claimPayoutCents` zeroes on `!noticeMet`, `!policyActive`, or `alreadySettled` |
| Scheduler / Night caller | Claim posts immediately in the tool (not Night); Night owns only premium (`settleDueNonCropPremiums`) and crop settlement (`insurance-night.ts:268` `indemnityCentsFromPolicy`, the prompt's resolved item) |
| Persisted state / invariants | `noncrop_claim_settled:<policy>:<reference>:<year>` in funds (`nonCropSettledClaimKey:378`) + claim count key; second claim on same reference/year → `ALREADY_FILED` (`insurance.ts:1248`) |
| Observation | Success: `NON_CROP_CLAIM_PAID` notice + payout fields. Denial (`payout<=0`): `CLAIM_DENIED` code with reason, **state unchanged, no persisted notice** (INS-07) |
| Ledger / NAV | One balanced posting `cash` debit / `other_income` credit (`insurance.ts:1306`); cash bucket feeds `computeNav` once |
| Exact symbols | `claimNoticeMet` (`:103`, 30-day `CLAIM_NOTICE_DAYS`), `coinsurancePayoutCents`, `claimPayoutCents`, `policyActive` |

**Reality:** coinsurance/notice/single-posting mechanics are genuinely live, but the
notice clock runs on the caller's `lossDay`: reporting `lossDay = today` always
satisfies the 30-day window regardless of when the incident/event actually occurred,
because loss evidence carries no day (Stage 3).
