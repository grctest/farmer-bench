# Stage 1 - Contract

Goal: the pollination contract exposes its bloom window and required hive count, reserves colonies once, and charges the documented booking fee.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_bees offers/accept_contract/inspect_contracts` | committed-artifact |
| Reachable | pass | needs living colonies; stand plan for reserved colonies | committed-artifact |
| Executed | pass | offer id/window/hives persisted; colonies reserved on accept | committed-artifact |
| Effective | pass | required hives vs delivered colonies sets coverage; fee from calibration | committed-artifact |
| Observable / recoverable | pass | `settlementKind`, settlement due day | committed-artifact |
| Settled / durable | pass | deposit, refund and settlement once-keyed (`pollinationDepositOnceKey`, `#pollinationDepositRefundOnceKey`, `#pollinationSettlementOnceKey`) | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE`.

## Findings

None.
