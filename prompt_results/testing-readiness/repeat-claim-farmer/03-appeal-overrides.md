# 03 — Appeal overrides

## Intent (docs)

`lat.md/information-programs.md#Insurance`: `appeal_insurance_denial` "resolves a recorded denial notice and ignores caller amount/date/evidence overrides"; `insuranceAppealDecision` applies a 60-day evidence window with `not_denied`, `late`, `insufficient_evidence` and `accepted` outcomes, and an accepted appeal pays the denied amount.

## Source path

- `insuranceAppealDecision` — `src/farmbench/engine/insurance-engine.ts:861` — pure decision over engine-supplied inputs; deadline anchored to the denial day; returns only `deniedCents` when accepted.
- `appeal_insurance_denial` — `src/farmbench/tools/registry/insurance.ts:1157` —
  - resolves the denial from recorded `INSURANCE_CLAIM_DENIED` notices (`findInsuranceClaimDenial`), with a caller `claimId` able only to narrow,
  - derives `deniedCents` from the notice and `evidenceComplete` from `claimDocumentsFiledForCrop`,
  - passes `denialAbsoluteDay` as both `lossDay` and `denialDay`, `state.clock` as `appealDay`,
  - records `ignoredArgs` for every caller override key,
  - pays through a balanced `cash`/`other_income` posting and one `INSURANCE_APPEAL_GRANTED` notice.

## Observed runtime behaviour (seed `1`)

A recorded denial notice (`claimId 'CLAIM-DENIED-1'`, `deniedCents 123456`, `day 20`) was placed on policy `POL-REPEAT`; acreage and proof-of-loss documents were present.

| Call | Result |
|---|---|
| `appeal_insurance_denial { policyId:'POL-REPEAT', claimId:'CLAIM-DENIED-1', deniedCents:99999999, denied:true, lossDay:1, appealDay:1, evidenceComplete:true }` | `OK`; `paidCents:123456`, `deniedCents:123456`, `reason:'accepted'`, `deadlineDay:80`, `windowBasis:'denial_day'`; `ignoredArgs:['deniedCents','denied','lossDay','appealDay','evidenceComplete']`; `other_income` Δ `+123456` |
| same appeal again | `APPEAL_DENIED` (`already_appealed`) — no second payout |
| fresh session, no recorded denial, caller sends `deniedCents:55555555` | `APPEAL_DENIED` (`no_denial`) — no cash movement |
| recorded denial on day 10, appeal on day 100 | `APPEAL_DENIED` (`late`), `overturned:false`, `paidCents:0`, `deadlineDay:70` |

The caller's `deniedCents: 99,999,999` did not change the payout; the engine paid the recorded `123,456`. Caller `lossDay: 1` and `appealDay: 1` did not move the window (the window is anchored to the denial day). Caller `evidenceComplete: true` did not substitute for the document lookup in `claimDocumentsFiledForCrop`.

## State changes, rejection codes and score effect

- Accepted appeal: one balanced ledger posting `cash` +123,456c / `other_income` +123,456c; one `INSURANCE_APPEAL_GRANTED` notice; NAV +123,456c.
- Rejected appeals: no ledger, cash, receivable or NAV movement; `APPEAL_DENIED` with `reason` in {`already_appealed`, `no_denial`, `late`}.
- The 60-day deadline is computed from the recorded denial day, so a denial recorded at year end is not already time-barred.

## Status

- Evidence class: `runtime-probed` (seed `1`) + `source-verified`
- Outcome: **pass** — caller amount, date and evidence overrides are ignored; only a recorded denial inside the window can pay.
