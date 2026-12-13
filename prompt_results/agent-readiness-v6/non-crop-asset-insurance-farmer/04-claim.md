# Stage 4 - Claim

The claim computes one payout from persisted policy state, coinsurance and the
notice clock derived from the recorded loss day; a caller `lossDay` is echoed
only. The prior INS-01 caller-day defect no longer reproduces. The payout is
posted once to cash/other income and keyed.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `claim_non_crop_loss` (`policyId`, `incidentId`/`eventId`, optional `lossCents`, `lossDay`, `reportedDay`) | Order 32.3, phase `M/A/E` | Claim handler | Resolves the loss, the observed loss day, the notice outcome, policy activity and payout | - | - | Denial returns reason, notice days, loss day/year and source | Cash debit / `other_income` credit | `src/farmbench/tools/registry/insurance.ts:1446-1684` | source-verified |
| Notice day authority | Same | Same | `nonCropObservedLoss` | Loss day from the incident's `openedDay` or the event's `startTick`; `noticeMet = reported >= loss && reported - loss <= 30` | - | Caller `lossDay` is listed in `ignoredArgs` | - | - | `src/farmbench/tools/registry/insurance.ts:125-173` | source-verified |
| Report day | Same | Same | Handler | `reportedDay` must equal the current day (past and future both rejected); the clock day is used | - | - | - | - | `src/farmbench/tools/registry/insurance.ts:1470-1513` | source-verified |
| Coinsurance | Same | Same | `claimPayoutCents` -> `deductiblePayoutCents` -> `coinsurancePayoutCents` | `min(loss x min(1, carried/required), min(carried, sumInsured)) - deductible`; required = 80% of asset value for peril-backed evidence | - | `nonCropRequiredCents` recomputes from the asset, not the stored `sumInsured x 80%` | - | - | `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents`, `#coinsurancePayoutCents`, `#nonCropRequiredCents` | source-verified |
| Once | Same | Same | Handler | `noncrop_settled:<policy>:<ref>:<year>` funds key checked before payout and stamped after; claim count increments | - | Replay returns `ALREADY_FILED` | - | - | `src/farmbench/engine/non-crop-insurance.ts#nonCropSettledClaimKey`, `#isNonCropClaimSettled` | source-verified |
| Denial | Same | Same | Handler | `CLAIM_DENIED` when payout <= 0, naming lapse or notice/deductible reason | - | - | - | - | `src/farmbench/tools/registry/insurance.ts:1591-1611` | source-verified |

## Walk decision

- `claimNoticeMet` and `coinsurancePayoutCents` compute one payout with
  underinsurance applied: **present**.
- A late claim fails closed: **present** (`CLAIM_DENIED`, zero payout).
- A second claim on the same loss is refused: **present**.
- Fully functional: **partially** - the evidence leg is manufactured (INS-03).
