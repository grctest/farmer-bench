# Findings and fixes

Ranked by severity. Every finding is source-verified against the current
checkout; none is runtime-probed.

## F-38-1 (High) - insurance settlement never nets disaster aid, so both can pay

- Severity: High
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent]]
  (disaster-aid.ts:171-197), [[src/farmbench/engine/disaster-aid.ts#disasterRecoveryPaidCents]]
  (disaster-aid.ts:199-217),
  [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]]
  (disaster-aid.ts:480-507),
  [[src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries]]
  (registry/disaster-aid.ts:264-315),
  [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]]
  (finance/insurance-night.ts:131-377).
- Why: the aid cap counts insurance only when `policy.settledYear ===
  yearIndex`, and crop policies settle solely on day-365 Night. An aid claim
  filed before day 365 therefore sees `priorRecoveryCents = 0` and may take the
  full `acres x 12,000` cap; the later insurance settlement pays the full
  indemnity without consulting `disasterRecoveryPaidCents`. Filing after
  settlement would instead be capped - total recovery depends on order, not on
  one ceiling.
- Exact fix: make the cap a single shared ledger. At insurance settlement,
  subtract prior disaster-aid recovery for the same event/field/year (and
  refuse or reduce the indemnity accordingly); or record insurance entitlement
  as a persisted recovery estimate when the claim is filed so aid sees it
  before settlement. Keep one `disasterRecoveryKey` writer per event/field/year.
- Positive regression: with aid already paid on an event, the year-end
  indemnity is reduced so aid + indemnity <= `acres x 12,000`.
- Negative regression: an aid claim filed after a settled indemnity is still
  capped exactly once, and a legitimate loss below the cap is unaffected.

## F-38-2 (Medium) - non-crop insurance has no aggregate annual indemnity cap

- Severity: Medium
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents]]
  (non-crop-insurance.ts:119-151),
  [[src/farmbench/engine/non-crop-insurance.ts#nonCropSettledClaimKey]]
  (non-crop-insurance.ts:372-401),
  [[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]]
  (`claim_non_crop_loss`, registry/insurance.ts:1446-1685).
- Why: the settled-claim key is per evidence reference (incident/event id), and
  each payout is capped only by `min(carried, sumInsured)`. Opening several
  incidents (up to 12, `MAX_INCIDENTS`) or claiming several events on one policy
  yields several payouts, each up to the carried value, with no per-policy-year
  aggregate ceiling. A second claim on the same asset can exceed its insured
  value.
- Exact fix: track paid indemnity per policy and crop year (a funds marker
  already exists as `noncrop_claim_count_`; add a paid-cents marker) and cap
  each payout at `min(carried, sumInsured) - paidThisYear`. Keep the per-
  reference settled key.
- Positive regression: after a 60% payout, a second claim on a new incident
  pays at most the remaining 40% of the carried value.
- Negative regression: two policies on different assets still each pay their
  own share.

## F-38-3 (Medium) - recovery cap does not aggregate across field scopes

- Severity: Medium
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/disaster-aid.ts#disasterRecoveryKey]]
  (disaster-aid.ts:162-168), called from
  [[src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid]]
  (disaster-aid.ts:475-499) and registry/disaster-aid.ts:250-263.
- Why: the key embeds `fieldId ?? 'farm'`. A farm-wide claim and a field-scoped
  claim on the same event/year use different keys, so each reads its own prior
  recovery and applies its own `acres x 12,000` cap. One filing's acres can be
  recovered twice under the two scopes.
- Exact fix: aggregate prior recovery across scopes - read both the farm key
  and every field key for the event/year (or make `fieldId` mandatory and key
  the cap on filed acres once per event/year). Apply the cap to the aggregate.
- Positive regression: after a farm-wide claim, a field claim on the same
  event/year returns `CLAIM_DENIED`/reduced payment.
- Negative regression: separate fields with separate losses still each pay up
  to the shared total cap.

## F-38-4 (Low) - eventLossCents can exceed the quoted exposure

- Severity: Low (documentation versus code)
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/events-breadth.ts#eventLossCents]]
  (events-breadth.ts:128-149); documented in
  [[lat.md/events-markets.md#Event magnitude and breadth]].
- Why: the compound factor is clamped to `[1, 2]` and multiplies the capped
  magnitude, so the result can be `2 x exposure`, while the doc says it "never
  exceeds the quoted exposure". The fire call site (events.ts:938-943) passes a
  compound factor.
- Exact fix: either clamp the result with `Math.min(exposureCents, ...)` or
  correct the doc to state the `2x` compound bound. Do not change the factor
  silently.
- Positive regression: a test pinning the documented maximum for
  `compoundFactor: 2`.

## Notes (not findings)

- Damage enters the stand once through agronomy/harvest; claim handlers only
  write policies, funds, scheduled items and receivables.
- The response score is data-only and full containment still leaves 25% of the
  incident loss (emergency-response.ts:686).
- Aid filing documents are semantic attestations verified against the persisted
  filing, not inspected artifacts - the documented seam.
