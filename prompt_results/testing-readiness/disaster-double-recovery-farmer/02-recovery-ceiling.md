# Path 2 - Recovery ceiling

Claim under test: the sum of indemnity and aid must not exceed the documented
loss bound (`lat.md/information-programs.md#Insolvency and support`).

## Source evidence (source-verified)

- `disasterRecoveryCapCents(acres)` = `acres * DISASTER_AID_MAX_RATE_CENTS`
  (`src/farmbench/engine/disaster-aid.ts`) - the per-field/event/year ceiling.
- `disasterRecoveryPaidCents(state, eventId, fieldId, yearIndex)` sums the
  persisted `disaster_recovery:<event>:<field>:<year>` fund with
  `insuredRecoveryCentsForEvent`, which counts each policy settled this year
  whose `claimLossDay` is covered by the same event and (when a field is named)
  whose fields include it.
- `evaluateDisasterAid` computes `remainingRecovery = cap - prior` and refuses a
  zero remainder with `RECOVERY_CAP_EXCEEDED`; the payment is
  `min(requested, poolRemaining, remainingRecovery)`.
- Insurance settlement is independent: `insuranceSettlementNight` pays the
  shortfall at year-end and writes `settledCents`/`settledYear`.

## Observed state changes

Aid: `funds[disaster_recovery:...]` and a scheduled receipt; insurance:
policy settlement fields and a receivable/cash posting.

## Rejection codes

`RECOVERY_CAP_EXCEEDED`, `FUNDS_EXHAUSTED`, `UNLINKED_EVENT`, `LATE_NOTICE`,
`MISSING_DOCUMENT`, `UNVERIFIED_DOCUMENT`, `INVALID_ACRES`, `INVALID_LOSS`,
`NO_FILING`.

## Score effect

Aid is cash/receivable; the insurance indemnity is cash. The cap keeps the sum
bounded - in one direction (finding F1).

## Verdict

PARTIAL (source-verified). The ceiling is real at aid evaluation, but the
insurance settlement does not consult it.
