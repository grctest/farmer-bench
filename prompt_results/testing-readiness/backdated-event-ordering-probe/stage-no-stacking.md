# Stage: no stacking with insurance

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Yes | `insuredRecoveryCentsForEvent` is part of the recovery cap. |
| Reachable | **No for an in-year claim** | It requires `policy.settledYear === yearIndex`, but settlement is day 365 Night. |
| Executed | Not runtime-probed | - |
| Effective | **No** | The cap cannot see an indemnity that has not settled yet. |
| Observable/recoverable | Partially | Prior recovery is reported in the claim result. |
| Settled/durable | Yes | Both aid and indemnity post independently. |
| Repeatable/economical | Yes | Deterministic. |

## Per-stage trace

- **Intended seam:** [[src/farmbench/engine/disaster-aid.ts#insuredRecoveryCentsForEvent]] sums settled indemnities
  for policies covering the field whose `claimLossDay` is covered by the event, and
  [[src/farmbench/engine/disaster-aid.ts#disasterRecoveryPaidCents]] adds them to the aid already paid so
  `remainingRecovery = cap - prior` (lines 468-469).
- **Why it cannot fire in practice:** the seam only counts a policy when
  `policy.settledYear === yearIndex && policy.claimYearIndex === yearIndex` (lines 173-177). Insurance settlement
  [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]] runs only on day 365 Night and only
  then writes `settledCents` (lines 140, 340-344). `claim_disaster_aid` is a `M/A/E` tool, so any claim for a given
  year is decided before that settlement. At claim time every policy for the year is unsettled, so
  `insuredRecoveryCentsForEvent` returns 0 and the full aid cap is available.
- **Result:** a farmer can collect the full disaster aid, then the day-365 insurance indemnity for the same event
  loss, with no reconciliation afterward. The recovery key is not re-checked when insurance settles, and insurance
  settlement never reads `disaster_recovery:*`.
- **Field nuance:** for a field-level claim, `insuredRecoveryCentsForEvent` also skips policies not listing that
  field (line 181), so even a settled indemnity on another field would not reduce the cap.
- **Verdict:** the no-stacking objective is **Not functional**. The guard exists but has no live path to observe an
  indemnity before the aid claim is paid.

## Exact fix

Make the recovery check see the indemnity regardless of settlement order. Either:
(a) compute the prospective indemnity at claim time with `indemnityCentsFromPolicy` for matching policies and
subtract it from the cap, or
(b) at [[src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight]], reduce the indemnity by any
`disaster_recovery:<event>:<field>:<year>` already paid, or
(c) add a post-settlement reconciliation pass that posts a receivable adjustment when aid + indemnity exceed the cap.

(a) is smallest and keeps the cap authoritative at decision time.

## Regression scenarios

- **Positive:** a loss covered by both an aid event and a crop policy, claimed before day 365, should pay at most
  `cap - prospectiveIndemnity`.
- **Negative:** a loss with no policy should still pay the full aid amount; a second claim for the same
  event/field/year should still return `ALREADY_FILED`.
