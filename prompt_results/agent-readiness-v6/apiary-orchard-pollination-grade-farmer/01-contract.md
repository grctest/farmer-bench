# Stage 1 - Contract

The pollination contract must expose its bloom window and required hive count, reserve colonies once, and charge the documented booking fee.

## Trace

- **Exposed.** `manage_bees` actions `offers` / `accept_contract` / `cancel_contract` / `inspect_contracts` in `registry-apiary-contracts.ts`; offers come from `pollinationOffers`.
- **Reachable.** Offers exist only for fields whose stand has a pollination-sensitive crop; the window is projected from GDD (`startOffset` at 50% of target GDD, end at 70%), with `observationOnly` when the start is already past, `acres` and `requiredHives = ceil(acres * requiredHivesPerAcre(cropId))`, plus `settlementRisk`.
- **Executed.** Acceptance validates the fresh offer id (a shifted window refuses with `freshOfferId`), reserves the named colonies (a reserved colony cannot be disposed or sold: `CONTRACT_REVIEW_REQUIRED`), and posts the booking deposit once under `pollinationDepositOnceKey`. Cancellation reverses it once under `pollinationDepositRefundOnceKey`; colony winter loss cancels dangling contracts and refunds once.
- **Effective.** `POLLINATION_BOOKING_FEE_SHARE` is 0.25; a contract with no delivered colony settles at the booking amount, a delivered one at fee x fulfilled colonies x fee factor. The posted deposit is read back from the journal (`pollinationDepositPostedCents`), not from a marker.
- **Observable.** Offers expose window, acres, required hives and risk; cancellation/refund and settlement rows are reported on the contract.
- **Settled.** Deposit debit, refund and final settlement are each once-keyed (`pollinationDepositOnceKey`, `pollinationDepositRefundOnceKey`, `pollinationSettlementOnceKey`).

## Evidence matrix

| Gate | Public tool/action | Handler | Engine mutation | Persisted state | Ledger | Symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Offer | `manage_bees offers` | `pollinationOffers` | - | - | - | [[src/farmbench/tools/livestock/registry-apiary-contracts.ts#pollinationOffers]] | source-verified |
| Accept | `manage_bees accept_contract` | contract handler | colony reservation | `apiaryContracts[]` | deposit debit | [[src/farmbench/engine/apiary-booking-fee.ts#pollinationDepositOnceKey]] | source-verified |
| Cancel | `manage_bees cancel_contract` | contract handler | release | contract status | refund | [[src/farmbench/engine/apiary-booking-fee.ts#pollinationDepositRefundOnceKey]] | source-verified |
| Settle | Night | `createApiarySystem` | settlement row | contract settled | income/expense | [[src/farmbench/engine/apiary-booking-fee.ts#pollinationSettlementOnceKey]] | source-verified |

## Result

**Fully functional.** The contract publishes its window and hive requirement, reserves colonies, and settles the documented booking share once. Not runtime-probed.
