# Findings and fixes

Ranked by severity. Every finding is source-verified against the current
checkout; none is runtime-probed.

## F-37-1 (Medium) - the appeal remedy is unreachable in the normal season flow

- Severity: Medium
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/insurance-engine.ts#insuranceAppealDecision]]
  (insurance-engine.ts:830-880, `deadlineDay = lossDay + windowDays`);
  [[src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial]]
  (insurance-engine.ts:968-1015, year filter at :976-987);
  [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]]
  (insurance-night.ts:131-377, denials written only at day 365: :287, :322);
  [[src/farmbench/tools/registry/insurance.ts#insuranceToolEntries]]
  (registry/insurance.ts:948-1108).
- Why: the only writers of `INSURANCE_CLAIM_DENIED` / `INSURANCE_CLAIM_BLOCKED`
  notices are the day-365 settlement pass. The appeal tool looks the denial up
  for the *current* `yearIndex` and measures the window from the *loss* day.
  By the time a denial exists, the year is over: a loss before roughly day 305
  is past `lossDay + 60`, and after rollover the denial's year no longer
  matches. The appeal path is therefore effectively dead evidence, even though
  its override handling is correct.
- Exact fix: anchor the window on the denial day
  (`deadlineDay = denialDay + windowDays`, falling back to loss day only when
  no denial day exists), and let the lookup accept a denial from the policy's
  `claimYearIndex` (not only the clock year) so an appeal on day 1 of the next
  year resolves the prior year's denial. Alternatively issue the denial notice
  when the claim is reported as incomplete rather than only at settlement.
- Positive regression: a denial written at day 365 can be appealed in the
  following year's first phase; an appeal past `denialDay + 60` returns
  `late`.
- Negative regression: caller-supplied `deniedCents`/`appealDay`/`windowDays`
  still appear only in `ignoredArgs`, and a grant still pays the persisted
  denied amount once.

## F-37-2 (Low) - duplicate-post prevention is attributed to the balance check

- Severity: Low (documentation/precision)
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/ledger.ts#assertLedgerBalanced]]
  (ledger.ts:429-459).
- Why: `assertLedgerBalanced` proves each posting balances; a replayed
  balanced posting passes it. The real single-posting guards are the
  `pp_paid:`, `noncrop_claim_settled:` and `settledYear` markers. Treating the
  balance check as a duplicate guard could hide a missing marker.
- Exact fix: keep the balance check, but assert marker presence in tests for
  each settlement path; do not rely on `assertLedgerBalanced` for dedupe.
- Positive regression: a test that manually strips a paid marker and replays
  the settlement still posts once because the ledger once key (or a second
  marker) blocks it.

## F-37-3 (Low) - coinsurance share has two formula authorities

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor]]
  (non-crop-insurance.ts:67-80, status at :908-912) versus
  [[src/farmbench/engine/non-crop-insurance.ts#coinsurancePayoutCents]]
  (non-crop-insurance.ts:35-57, settlement via registry/insurance.ts:1581-1590).
- Why: both compute `carried / (replacement x requiredPct)` clamped to 0..1;
  a change to one (rounding, cap) can make the displayed penalty disagree with
  the paid share.
- Exact fix: implement `coinsurancePenaltyFactor` as
  `coinsurancePayoutCents(1, carried, required, 1)` or have the status read the
  same payout helper.
- Positive regression: a test asserting `penaltyFactor === payout / loss` for
  a 50%-carried policy.

## F-37-4 (Low) - already-granted check matches claim ids by substring

- Severity: Low
- Evidence class: source-verified
- File/symbol: [[src/farmbench/engine/insurance-engine.ts#insuranceAppealAlreadyGranted]]
  (insurance-engine.ts:1018-1027), called at registry/insurance.ts:1000-1011.
- Why: `notice.id.includes(encodeURIComponent(claimId))` treats a claim id that
  is a prefix of another claim id as already granted, refusing a legitimate
  second appeal.
- Exact fix: compare the encoded claim id as a whole notice segment (split the
  notice id on `:` and compare segments), not a substring.
- Positive regression: a granted appeal for `claim-1` does not block
  `claim-10`.

## Notes (not findings)

- Three filings with reworded text collapse to one identity because the claim
  key uses policy/event/year only; the tool has no wording input to launder.
- The prevented-planting acre pools (`pp_claimed:`, `pp_policy:`) bound a
  distinct-event replay even when the agent supplies a different event id.
