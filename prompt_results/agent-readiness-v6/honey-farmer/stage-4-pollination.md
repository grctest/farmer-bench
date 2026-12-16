# Stage 4 - Pollination

Goal: offers/accept/inspect contracts; offer discovery, hive counts, effective hives, required hives per acre, reserved colonies, field seams, windows, delivery evidence, booking-fee or revenue settlement, missed-contract standing.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `manage_bees action=offers|accept_contract|cancel_contract|inspect_contracts` routed to `manageApiaryContracts` | source-verified (`src/farmbench/tools/livestock/apiary.ts:18-37`) |
| Reachable | pass | needs living colonies and an offer; stand plan required for reserved colonies | committed-artifact |
| Executed | pass | colonies are reserved on accept and released on cancel (resolved F100-02); direction `rent-out` posts debit cash / credit custom_work | committed-artifact |
| Effective | pass | `effectiveHives`, `requiredHivesPerAcre` and `pollinationFactor` convert reserved colonies into crop benefit; fee is `calibratedPollinationFeeCentsPerHive` | committed-artifact |
| Observable / recoverable | pass | `inspect_contracts` returns `settlementKind` (resolved HNY-05); `settlementDueDay` deadline readout | committed-artifact |
| Settled / durable | pass | booking deposit, refund and final settlement are once-keyed on the offer identity (`pollinationDepositOnceKey`, `#pollinationDepositRefundOnceKey`, `#pollinationSettlementOnceKey`); `assertApiaryContracts` re-derives settled cents | committed-artifact |

## Trace

- Tool: `manage_bees offers/accept_contract/cancel_contract/inspect_contracts`.
- Owner symbols: `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`; `src/farmbench/engine/bees.ts#activePollinationContractColonyIds`; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` (0.25).
- Invariants: `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`.
- Ledger/NAV: deposits, refunds, settlement.

## Findings

None confirmed (the prior High revenue-direction and cancel items are resolved).
