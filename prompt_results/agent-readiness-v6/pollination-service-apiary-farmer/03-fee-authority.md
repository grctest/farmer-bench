# Stage 3 - Fee authority

Is `calibratedPollinationFeeCentsPerHive` the live price, immune to caller and
channel-gate override, and does settlement post the right direction once?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Fee source | `calibratedPollinationFeeCentsPerHive()` is the midpoint of `CALIBRATED_APIARY.pollinationContractCentsPerHive` (`src/farmbench/engine/calibrated-livestock.ts:420`) | source-verified | pass |
| Offer price | `feeCentsPerHive = max(1, round(calibrated * bidFactor))`, where `bidFactor` is `0.9 + uniform(seed, ...) * 0.2` (`registry-apiary-contracts.ts:172-182`) | source-verified | pass |
| Caller immunity | `accept_contract` never reads a caller fee/price; it persists `offer.feeCentsPerHive` (`registry-apiary-contracts.ts:486`); the generated `manage_bees` schema has no fee argument | source-verified | pass |
| Channel-gate immunity | the pollination fee does not pass through the honey `buyerChannelGate`; that gate applies only to honey sales (`registry-livestock-sales.ts`) | source-verified | pass |
| Deposit | `fee * colonyIds * POLLINATION_BOOKING_FEE_SHARE` (0.25), posted once-keyed `cash` debit / `custom_work` credit at acceptance (`pollinationDepositOnceKey`) | source-verified | pass |
| Deposit refund | cancel posts `custom_work` debit / `cash` credit once (`pollinationDepositRefundOnceKey`); the posted amount is read from the ledger with a legacy marker fallback | source-verified | pass |
| Delivery settlement | Night: `fee * fulfilledColonies * (1 - falloutDock) * forageScale * coverage * settlementRiskFactor`, minus the posted deposit; rent-out posts `cash` debit / `custom_work` credit under `pollinationSettlementOnceKey` (`src/farmbench/engine/bees.ts` settlement loop) | source-verified | pass |
| Booking-only fallback | no delivered colony settles `fee * colonyIds * 0.25`, so the night payable is 0 after the deposit and the contract is marked `settlementKind: 'booking'` (`POLLINATION_BOOKING_FEE_SHARE`) | source-verified | pass |
| Risk pricing | `pollinationSettlementRiskFactor` reads the offer's `settlementRisk` string through a published table, not a caller-supplied factor (`bees.ts:485`) | source-verified | pass |
| Once | settlement postings are keyed by contract and year; replay cannot mint a second payment | source-verified | pass |
| Observable | accept result returns `feePosted`, `feeDepositCents`, `settlementDueDay`; settlement persists `settlementCents`, `feeFactor`, `settlementRiskFactor`, `depositAppliedCents`, `deliveryBasis` | source-verified | pass |
| Invariants | `assertApiaryContracts` checks fee is a non-negative safe integer and settlement arithmetic matches | source-verified | pass |

## Trace

- Public tool/action: `manage_bees action=accept_contract|cancel_contract`.
- Engine: `calibratedPollinationFeeCentsPerHive` (`calibrated-livestock.ts:420`),
  `pollinationSettlementRiskFactor`, `createApiarySystem` settlement
  (`src/farmbench/engine/bees.ts`), `pollinationDepositOnceKey`/
  `pollinationSettlementOnceKey` (`src/farmbench/engine/apiary-booking-fee.ts`).
- Ledger: `cash`/`custom_work` at deposit and settlement,
  `contractor_expense`/`cash` for rent-in contracts.

## Notes

- The only variation from the calibrated midpoint is the seeded bid factor, which is
  not caller-controlled.
- The deposit is an asset (`custom_work`) that is applied against settlement, so the
  total received equals the settlement, not the settlement plus deposit.
