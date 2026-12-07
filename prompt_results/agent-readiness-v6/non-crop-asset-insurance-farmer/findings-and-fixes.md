# Findings and fixes

Ranked by severity. Every finding is source-verified against the current tree.

## Critical - INS-03: mere asset ownership is accepted as a total loss

- Severity: **Critical**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` (lines 659-663).
- Why: when no incident or event matches, the function returns the insured asset's book value as `lossCents` with `source: 'asset'`. `claim_non_crop_loss` then pays the coinsurance/deductible result and records a settled key. An agent can therefore collect an indemnity once per asset per year without any peril, damage record or condition change. This is a money-creation path, not an insurance recovery.
- Exact fix: remove the unconditional asset fallback. Require a matching incident or an active event on the asset, or a persisted damage record written by a damage-producing engine path. Keep `asset.valueCents` only as a cap on a documented loss. Return `NO_LOSS_RECORD` otherwise.
- Positive regression: create an active event targeting the insured machine, claim with its `eventId`, assert one payout capped by asset value and one settled key.
- Negative regression: register a policy on a healthy asset with no incident/event, claim, assert `NO_LOSS_RECORD`, zero cash change and no settled key.

## High - INS-01: claim notice window trusts caller `lossDay`

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (lossDay at line 1166, notice at line 1264).
- Why: the loss evidence has a reference and an implicit day (incident opened day or event window), but `claimNoticeMet` is called with the caller's `lossDay`. A caller can report an old loss as if it happened today, defeating the 30-day notice gate.
- Exact fix: derive the loss day from `resolved.evidence` (incident `openedYearIndex/openedDay`, event start tick/day, or a persisted damage timestamp) and use that for `claimNoticeMet`; reject or ignore a caller `lossDay` that differs. Add it to `ignoredArgs`.
- Positive regression: incident opened 10 days ago, claim today, assert notice met and payout allowed.
- Negative regression: incident opened 40 days ago, claim today with `lossDay = today`, assert `CLAIM_DENIED` for a missed notice window.

## High - INS-02: underwriter inspection has no live caller

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection` (line 274); `#inspectNonCropPolicy` (line 307).
- Why: the helper computes premium uplift, exclusions and renewal eligibility, but no tool, work order or Night pass calls it. `nonCropInspectionKey` is never persisted. The advertised inspection stage is dead.
- Exact fix: register a provider-visible inspection action (or run `inspectNonCropPolicy` in the annual premium pass), persist the returned key and outcome, apply `premiumUpliftPct`/exclusions to the next premium and expose the result with an enabling tool in `get_non_crop_insurance`.
- Positive regression: policy with high upkeep debt gets an uplift/exclusion and status names the inspection result.
- Negative regression: well-maintained asset with complete records gets no uplift and `renewalOffered: true`.

## High - INS-04: lapsed policy can be re-enrolled without paying premium

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/insurance.ts#renew_non_crop_policy` (lines 1104-1141); `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums` (lines 748-814).
- Why: the Night pass posts the annual premium only on `policy.renewalDay`. Re-enrol merely appends a marker, after which `policyActive` returns true and a claim can pay. The agent obtains coverage for the rest of the year without the premium that lapse was enforcing.
- Exact fix: require and post the current-year premium (or a published prorated reinstatement) inside `renew_non_crop_policy`, write `nonCropPremiumPaidKey`, and reject re-enrol with `INSUFFICIENT_FUNDS` when cash is short. Claims should require the paid key for the current year.
- Positive regression: lapsed policy, sufficient cash, re-enrol posts exactly one premium and a later valid claim pays.
- Negative regression: lapsed policy, insufficient cash, re-enrol fails and the claim remains denied.
