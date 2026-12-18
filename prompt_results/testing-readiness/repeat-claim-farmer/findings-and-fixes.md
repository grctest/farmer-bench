# Findings and fixes - repeat-claim farmer

Ranked by severity. Evidence is source-verified in this checkout unless marked
`runtime-probed`. No test suite was run. The prior report's leads were checked:
its appeal-helper note is still present (re-filed here as F3 with current
lines); its coinsurance duplicate-formula note is still present (F4).

| Id | Severity | Evidence | Finding | Fix |
|---|---|---|---|---|
| F1 | Medium | source-verified `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial:941-969`, `src/farmbench/engine/finance/insurance-night.ts#claimDenialNotice:35-59`, `src/farmbench/tools/registry/insurance.ts#appeal_insurance_denial:950-982` | The appeal path cannot reach an engine-recorded denial. Denials are written only at day-365 Night; the next interactive phase is year+1 day 1, while the denial lookup requires the current `yearIndex`. The 60-day window also starts at the loss day, which is already past by day 365 for any loss before day 305. The tool therefore answers `no_denial` for every real denial. | Scope the lookup to the denial itself: search the latest denial for the policy (optionally the caller claimId) regardless of current year, then enforce `appealDay <= lossDay + 60` in absolute days. Store the appealable denial on the policy or a claim record so it survives the year roll. Add a regression: loss day 340, denial at 365, appeal at year+1 day 5 -> accepted; appeal at day 30 of the next year (>60 days from loss) -> `late`. |
| F2 | Low | source-verified `src/farmbench/tools/registry/insurance.ts#report_crop_loss:496-515,556-583`, `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice:1096-1102` | The crop-loss notice day is self-attested. On the first filing the loss day is the caller's `lossDay` (default today), bounded only to `1..currentDay`; no persisted event, incident or damage record is consulted. An agent whose loss happened on day 100 can report on day 110 with `lossDay: 110` and be recorded as timely. Non-crop claims already derive the day from incident/event evidence (`nonCropObservedLoss:129-168`). | Derive `lossDay` from an authoritative record: the active catalog event covering the damage day (or an opened incident), and refuse with `UNLINKED_EVENT`/`NO_LOSS_RECORD` when none exists. Keep the caller day only as a narrowing hint, and list it in `ignoredArgs` when overridden. Regression: loss at event day 100, report day 110 -> `INSURANCE_CLAIM_LATE`; honest day-102 report -> `OK`. |
| F3 | Low | source-verified `src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision:803-853`; runtime-probed (window override flips `late` -> `accepted`) | The exported pure evaluator trusts its `deniedCents`, `lossDay`, `appealDay`, `evidenceComplete` and `windowDays` arguments. The live tool ignores caller keys, but the export surface invites a future caller to pass caller authority. | Split the API: an internal `(denial, clock, documents) -> decision` wrapper that derives every field from state, and keep the arithmetic helper unexported or clearly marked state-arguments-only. |
| F4 | Info | source-verified `src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor:65-78` vs `#coinsurancePayoutCents:40-54` | The coinsurance share is implemented twice (factor helper and payout inline). They agree today (probe: 0.625 for the documented example) but can drift. | Make `coinsurancePayoutCents` call `coinsurancePenaltyFactor` so one formula is authoritative. |
| F5 | Info | source-verified `src/farmbench/engine/ledger.ts#assertLedgerBalanced:438-479`; runtime-probed | A duplicated balanced posting still balances, so the balance assertion is not the anti-duplicate guard the prompt implies; `settledYear`/`pp_paid:` markers and once keys are. | Keep the balance check as an integrity backstop and state in the docs that idempotency is owned by settlement markers/once keys, not by the balance check. |

## What held

- `preventedPlantingClaimKey` is policy/event/year; repeated filings of one multi-day event return `ALREADY_FILED` before any posting.
- Policy-acre, crop-year cumulative and filed-acre caps bound prevented planting.
- The 3-day crop and 30-day non-crop windows are enforced in the engine; late crop notices fail readiness with `late_notice`.
- Appeal tool ignores caller amount/date/evidence/claim-id overrides and pays only a recorded denied amount.
- Coinsurance caps the non-crop payout at the documented share.
- Settlement stamps `settledYear` and a paid marker, and the ledger rejects duplicate once keys.
