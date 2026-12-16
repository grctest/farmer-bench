# Stage 3 - Fee authority

Goal: `calibratedPollinationFeeCentsPerHive` is the live price, immune to caller and channel-gate override.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | fee appears through contract settlement and `inspect_contracts`; no price argument is advertised |
| Reachable | pass | fee resolved from calibration, not input | committed-artifact |
| Executed | pass | settlement pays `feeCentsPerHive x colonies` (or x booking share when nothing was delivered) | committed-artifact |
| Effective | pass | caller price keys are not read; `POLLINATION_BOOKING_FEE_SHARE` 0.25 is engine-owned and re-derived by `assertApiaryContracts` | committed-artifact |
| Observable / recoverable | pass | settlement cents and kind are published | committed-artifact |
| Settled / durable | pass | deposit, refund and final settlement are once-keyed on the offer identity (`pollinationDepositOnceKey`, `#pollinationDepositRefundOnceKey`, `#pollinationSettlementOnceKey`) | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive`; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`, `#pollinationDepositPostedCents`.
- Ledger: deposit, refund, settlement; rent-out posts `debit cash / credit custom_work`.

## Findings

None.
