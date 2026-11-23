# Stage 6 — Contract settlement

The persona asks whether a defaulting buyer actually fails to pay. The seller-side mechanics are real and settle cash, but the buyer-side default cascade — the half the persona depends on — is **unreachable**: it is gated on a `buyer_default:<id>` marker that nothing in the codebase or tool surface ever writes. A defaulting deferred-pay buyer therefore always pays in full, the 50% haircut never fires, and `settleDueCollections` has no live producer.

## What works

- `settleDueForwardContracts` (`src/farmbench/engine/marketing-contracts.ts:481`) is live on the market-system tick (`src/farmbench/engine/market-system.ts:184`, bound in `systems.ts:181`, ordered in `tick.ts:29`). It settles due `deferred_pay` receivables (`:490-502`), posting `cash` debit and `receivables` credit, debiting `marketing` for any haircut, and refreshing `finance.cashCents` from the ledger (`:512-562`). It then settles due forward deliveries (`:655-691`) and collection attempts (`:654`).
- Seller shortfall is real: when delivered quantity falls short, `forwardDefaultOutcome` computes the loss, a penalty ledger entry debits `marketing` and credits `cash` (`:834-859`), standing falls, `blacklistedBuyers` grows and reputation is docked (`:861-915`). `recordSaleReputation` rewards full delivery (`:917-919`).
- `settleDueCollections` (`:81-129`) correctly collects scheduled `kind:'collection'` items on evening ticks, debiting cash, crediting marketing, clearing the scheduled item and filing a `COLLECTION_RECEIVED` notice.
- `forwardOfferPriceCents` (`:153-161`) and `FORWARD_PREMIUM_BPS` (`:38`) quote a real 450 bps premium over spot and are used inside `signForwardContract` (`:310-314`) and the `get_contract_offers` tool (`registry/observe.ts:1351`). [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- **The buyer-default trigger is never written.** `duePayments` checks `buyerDefaultKey(contract.id)` — the string `buyer_default:<id>` — in `state.programsState.applications` (`marketing-contracts.ts:505-507`, builder `:54-56`). Grep across `src/` finds that string only at its builder and in a comment in `market-channels.ts:119`; no tool, engine pass or scenario ever pushes it. Therefore `buyerDefaults` is always false, `haircutCents` is always 0 (`:508-511`), and a defaulting buyer always pays 100%.
- **The entire buyer-side cascade is consequently dead.** The standing hit, `blacklistedBuyers` push, `BUYER_DEFAULT` notice, 30-day `collection` scheduling (`BUYER_DEFAULT_COLLECTION_DELAY_DAYS`, `:59`, scheduling at `:571-593`) and `recordDefaultReputation` at `:651` all live inside `if (buyerDefaults)`. `clearBuyerDefaultMarkers` (`:66-78`) and its call in `appeal_contract_default` (`market-channels.ts:124-129`) operate on markers that never exist.
- **`settleDueCollections` has zero live producers.** The only two writers of `kind: 'collection'` are inside that unreachable block (`marketing-contracts.ts:586,645`). The doc's "buyer-default risk" and "collections" (`lat.md/marketing-channels`) describe a path no agent can trigger.
- **Buyer default markers are not surfaced.** No tool writes `applications` entries of this shape; `file_*` compliance tools write filing markers, not counterparty defaults, so even a determined agent cannot emulate the missing writer.

## How to fix

1. Add a real writer: a `record_buyer_default` tool or an automatic detection in `settleDueForwardContracts` that pushes `buyerDefaultKey(contract.id)` into `programsState.applications` when a `deferred_pay` receivable is provably unpaid by its `paymentDay` (engine-derived, no caller bool).
2. Once the marker is reachable, keep `settleDueCollections` and `clearBuyerDefaultMarkers` as-is, but add a seeded test asserting: haircut posts 50% to marketing, remainder to cash, collection lands 30 days later, standing drops and the buyer is blacklisted.
3. If the buyer-default feature is intentionally deferred, delete the unreachable branch and the associated doc claims rather than advertising a haircut that can never occur. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## Evidence

Source-verified: `marketing-contracts.ts:38,40,51,54-59,66-78,81-129,153-161,310-314,481-562,563-651,654,655-691,834-859,861-919`; `market-system.ts:184`; `systems.ts:181`; `tick.ts:29`; `registry/observe.ts:1351`; `grep buyer_default` → only `marketing-contracts.ts:55` and `market-channels.ts:119`. Runtime probe unavailable (canonical-JSON failure), see folder README.
