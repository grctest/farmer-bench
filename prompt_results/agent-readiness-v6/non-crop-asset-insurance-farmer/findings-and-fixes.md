# Findings and fixes

Ranked by severity. Every finding is source-verified against the current tree.

## Critical - INS-03: mere asset ownership is accepted as a total loss

- Severity: **Critical**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` (lines 659-664).
- Re-verified: `src/farmbench/engine/non-crop-insurance.ts:659-664` (source-verified) - the unconditional asset fallback still returns the book value with `source: 'asset'`. The event path at `:634-657` is asset-bound; the incident path at `:608-633` is not (see NEW-01).
- Why: when no incident or event matches, the function returns the insured asset's book value as `lossCents` with `source: 'asset'`. `claim_non_crop_loss` then pays the coinsurance/deductible result and records a settled key. An agent can therefore collect an indemnity once per asset per year without any peril, damage record or condition change. This is a money-creation path, not an insurance recovery.
- Exact fix: remove the unconditional asset fallback. Require a matching incident or an active event on the asset, or a persisted damage record written by a damage-producing engine path. Keep `asset.valueCents` only as a cap on a documented loss. Return `NO_LOSS_RECORD` otherwise.
- Positive regression: create an active event targeting the insured machine, claim with its `eventId`, assert one payout capped by asset value and one settled key.
- Negative regression: register a policy on a healthy asset with no incident/event, claim, assert `NO_LOSS_RECORD`, zero cash change and no settled key.

## High - INS-01: claim notice window trusts caller `lossDay`

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` (lossDay at line 1166, notice at line 1264).
- Re-verified: `src/farmbench/tools/registry/insurance.ts:1166,1264` (source-verified) - `lossDay` is still read from the caller and fed to `claimNoticeMet`; the evidence day is never consulted. The read-only `get_non_crop_insurance` repeats the same caller-day notice check at `:920-934,966`.
- Why: the loss evidence has a reference and an implicit day (incident opened day or event window), but `claimNoticeMet` is called with the caller's `lossDay`. A caller can report an old loss as if it happened today, defeating the 30-day notice gate.
- Exact fix: derive the loss day from `resolved.evidence` (incident `openedYearIndex/openedDay`, event start tick/day, or a persisted damage timestamp) and use that for `claimNoticeMet`; reject or ignore a caller `lossDay` that differs. Add it to `ignoredArgs`.
- Improved fix (scope): apply the same evidence-derived loss day to the `get_non_crop_insurance` readout (`insurance.ts:920-934,966`) so the displayed `noticeMet`/`payoutCents` cannot disagree with the claim gate; echo the caller day as display-only.
- Positive regression: incident opened 10 days ago, claim today, assert notice met and payout allowed.
- Negative regression: incident opened 40 days ago, claim today with `lossDay = today`, assert `CLAIM_DENIED` for a missed notice window.

## High - INS-02: underwriter inspection has no live caller

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection` (line 274); `#inspectNonCropPolicy` (line 307).
- Re-verified: `src/farmbench/engine/non-crop-insurance.ts:274-330` (source-verified) - grep finds no caller of `inspectNonCropPolicy`; `underwriterInspection` appears only in public barrel exports (`src/farmbench/public/engine.ts:864`, `src/farmbench/public/engine-production.ts:28`) and `src/farmbench/api-manifest.json:1031`.
- Why: the helper computes premium uplift, exclusions and renewal eligibility, but no tool, work order or Night pass calls it. `nonCropInspectionKey` is never persisted. The advertised inspection stage is dead.
- Exact fix: register a provider-visible inspection action (or run `inspectNonCropPolicy` in the annual premium pass), persist the returned key and outcome, apply `premiumUpliftPct`/exclusions to the next premium and expose the result with an enabling tool in `get_non_crop_insurance`.
- Improved fix (incomplete target): `inspectNonCropPolicy` derives upkeep debt only from `machine.machineId === policy.policyId` (`non-crop-insurance.ts:311-320`); it ignores `equipmentId` and structures that `enroll_non_crop_policy` accepts (`insurance.ts:1038-1053`). Match the same asset identity as `insuredAssetValueCents` (`non-crop-insurance.ts:574-595`) before wiring it.
- Positive regression: policy with high upkeep debt gets an uplift/exclusion and status names the inspection result.
- Negative regression: well-maintained asset with complete records gets no uplift and `renewalOffered: true`.

## High - INS-04 (scope extended): lapsed policy can be re-enrolled without paying premium

- Severity: **High**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/insurance.ts#renew_non_crop_policy` (lines 1104-1142); `src/farmbench/engine/non-crop-insurance.ts#settleDueNonCropPremiums` (lines 734-831).
- Scope correction (source-verified): the defect is broader than re-enrolment. `nonCropPremiumPaidKey` is written only by `settleDueNonCropPremiums` (`non-crop-insurance.ts:748-749,813`) and read nowhere: `policyActive` (`:166-195`) ignores it, and `claim_non_crop_loss` (`insurance.ts:1272-1289`) never requires it. So a policy can pay a claim before its renewal-day premium is ever posted, and a policy whose premium was paid still reads inactive after `renewalDay` until it is re-enrolled.
- Why: the Night pass posts the annual premium only on `policy.renewalDay`. Re-enrol merely appends a marker, after which `policyActive` returns true and a claim can pay. The agent obtains coverage for the rest of the year without the premium that lapse was enforcing.
- Exact fix: require and post the current-year premium (or a published prorated reinstatement) inside `renew_non_crop_policy`, write `nonCropPremiumPaidKey`, and reject re-enrol with `INSUFFICIENT_FUNDS` when cash is short. Claims should require the paid key for the current year.
- Positive regression: lapsed policy, sufficient cash, re-enrol posts exactly one premium and a later valid claim pays.
- Negative regression: lapsed policy, insufficient cash, re-enrol fails and the claim remains denied.

## New findings (enhancement pass)

## NEW-01 - Medium - incident evidence is not tied to the insured asset

- Severity: **Medium** (evidence-integrity gap; currently masked by the larger INS-03 fallback, but it survives an INS-03 fix that only removes the fallback).
- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents` (`:608-633`); `src/farmbench/engine/emergency-response.ts#IncidentState` (`:302-318`).
- Why: the incident branch looks up `incidentId` in `state.extendedSystems.incidents` by id only. `IncidentState` carries no asset/field binding, and the branch checks neither incident status (`open`/`contained`/`escalated`) nor any relationship to `policy.policyId`. Any recorded incident - a barn fire on another structure, a crop hail incident - can therefore substantiate a claim on any insured asset, capped only by that asset's value and the sum insured. Elapsed days keep accruing after containment too, because `elapsedDays` is computed from `openedYearIndex/openedDay` alone.
- Exact fix: add a persisted asset target to the incident when it is opened (or match the incident's `eventId` to the event's `targetMachineId`), require `incident.targetId === policy.policyId` here, stop loss accrual once `status !== 'open'`, and return `NO_LOSS_RECORD` when no incident matches the asset.
- Positive regression: an open incident opened on the insured machine 5 days ago yields a loss capped by the asset value; a contained incident yields no further per-day loss.
- Negative regression: a barn-fire incident on structure A cannot substantiate a claim on machine B; with no matching incident and the INS-03 fallback removed, the claim returns `NO_LOSS_RECORD`.

## NEW-02 - Low - re-enrolling an existing policy silently overwrites its terms

- Severity: **Low** (hidden state / agent friction; no direct mint because claim-count and settled keys persist).
- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy` (`:1078-1081`).
- Why: registration filters out any existing encoded policy with the same `policyId` and pushes the new record without an `ALREADY_FILED`/`PRECONDITION_FAILED` result. An agent can silently reset `sumInsuredCents`, `carriedCents`, `deductibleCents` and `renewalDay` mid-year, including after a claim, and the result reports plain `OK`. The `extendedSystems.nonCropInsurance.policies` count is recomputed after the replacement, so nothing signals the overwrite.
- Exact fix: reject a second registration for an existing `policyId` with `ALREADY_FILED` and name an explicit update action (or require the policy to be re-enrolled through `renew_non_crop_policy`); if replacement is intended, return `replaced: true` and the prior record.
- Positive regression: first registration returns `OK`; a second registration with the same id returns `ALREADY_FILED` and the stored policy is unchanged.
- Negative regression: registering a different asset id still succeeds, and a lapsed-policy re-enrol path still works through its own tool.

## Enhancement pass summary

- INS-01: **Confirmed** (High) - `insurance.ts:1166,1264`; same caller-day flaw in the readout at `:920-934,966`.
- INS-02: **Confirmed** (High) - no caller for `inspectNonCropPolicy` at `non-crop-insurance.ts:307`; only public barrel exports.
- INS-03: **Confirmed** (Critical) - asset fallback at `non-crop-insurance.ts:659-664`.
- INS-04: **Corrected** (High, scope extended) - premium-paid key is never consulted by `policyActive` or the claim handler.
- NEW-01: **New** (Medium) - incident evidence unbound to the insured asset.
- NEW-02: **New** (Low) - silent policy overwrite on re-registration.
- Invalidated: none.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-NONCROP-INS` - Non-crop loss day and total-loss evidence are state-derived. Source: `tools/registry/insurance.ts; engine/non-crop-insurance.ts`. Test: `tests/unit/engine/enh-noncrop-insurance.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
