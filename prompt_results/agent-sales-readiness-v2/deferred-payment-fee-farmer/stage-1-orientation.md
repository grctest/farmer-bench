# Stage 1 - Orientation

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `src/farmbench/engine/marketing-contracts.ts` deferred_pay sign/read (`:434-435`, `:521-526`, `:685`, `:1460-1468`), `src/farmbench/engine/markets.ts#ForwardMarketingContract`, `src/farmbench/tools/registry/markets.ts` contract tool.

## What works

A deferred-pay contract is a persisted record carrying type, quantity, unit, delivery day, payment day and `receivableCents`; the market/contract reads expose it and the signing tool validates that a deferred-pay payment day is not the delivery day. The agent can see the deferred term and the collection day before accepting the sale.

## What is broken

The status does not publish the storage-fee schedule or the projected fee for the contract, and no buyer standing is attached to the deferred-pay readout. The fee is invisible because it is never computed (stage 2).

## Fix

Add `storageFeeCents` (from the published band), `netReceivableCents` and buyer standing to the deferred-pay contract row.
