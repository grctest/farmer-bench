# Stage 1 - Orientation

Question: does status expose the deferred term, the storage-fee schedule, the collection day and
counterparty standing before the sale is accepted?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Deferred term | `sign_marketing_contract` (type `deferred_pay`) | requires `paymentDay` 1..365, must follow delivery | `src/farmbench/engine/marketing-contracts.ts:428`, `:519` |
| Payment/collection day | contract fields | `paymentYearIndex`, `paymentDay` | `src/farmbench/engine/marketing-contracts.ts:666` |
| Storage-fee schedule | none on the contract | contract carries no storage months or fee quote | `src/farmbench/engine/marketing-contracts.ts:645-680` |
| Counterparty standing | `getBuyerStanding` at delivery | persisted standing and terms multiplier | `src/farmbench/engine/marketing-contracts.ts:1098` |
| Receivable view | observation | `receivableCents` surfaced in marketing alerts | `src/farmbench/engine/observe-alerts.ts:549` |

## What works

- The deferred term is validated at signing: a payment day is mandatory, must be 1..365, must
  follow the delivery day, and rolls to the next year when it does not.
- Buyer standing is read from persisted state at delivery, never from the caller.

## What is broken or missing

- **The storage-fee schedule is not exposed**, because the contract stores no storage term and
  the fee helper is never called. An agent cannot see the cost of waiting before accepting.
- Counterparty standing is not shown at signing time (only used at delivery).

## Fixes

- Persist a storage term (delivery -> payment days) and publish the quoted fee in the signing
  result and status, so the agent sees the schedule before committing.
- Surface buyer standing and default history at signing.
