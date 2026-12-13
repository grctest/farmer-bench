# Stage 6 - Settlement

**Question:** does `settleDueForwardContracts` post real cash or a receivable for each variant?

**Answer:** yes.

## What works (source-verified)

- `settleDueForwardContracts` is called on every market-system step (`src/farmbench/engine/market-system.ts:551`), not only at Night. It processes `open` contracts whose delivery slot matches the current phase and whose delivery day is due (`src/farmbench/engine/marketing-contracts.ts:1082-1090`).
- For each contract it delivers matching inventory lots through `sellSpotLot` (`:1151-1297`), posting to `cash` for forward/HTA/basis/min-price and to `receivables` for `deferred_pay` (`:1260-1278`, `:1294-1296`; `src/farmbench/engine/markets.ts:940-1137`).
- Deferred-pay receivables are collected on the payment day in the evening phase, moving `receivables` to `cash` (`marketing-contracts.ts:840-921`); the checked-in test `tests/unit/engine/markets-finance.test.ts:214-259` asserts the receivable and its collection (read, not run).
- Each contract is updated with status, delivered quantities, shrink, drying, shortfall, settlement cents, receivable and a receipt (`:1458-1485`), and the rows are written back (`:1488-1497`).
- `lat.md/marketing-channels.md` and `lat.md/finance.md` describe the ledger postings; `SettlementReceipts` are observable through `get_contract_settlement`.

## What is broken or missing for an agent

- **Sample-grade override (P34-04).** For a lot whose effective grade is `sample`, `sellSpotLot` ignores the contract-derived price and settles at the elevator quote (`src/farmbench/engine/markets.ts:1031-1038`), while the contract updates as if the contract price were paid. The receipt does not record the override.
- **Buyer nonpayment is unreachable (P34-05).** The deferred-payment haircut path (`marketing-contracts.ts:853-1019`) reads `buyer_default:<contract>` markers, but no production code writes that marker (reference scan across `src/`; `lat.md/marketing-channels.md` says the same). So the buyer-default haircut, blacklist and appeal path cannot occur end-to-end from a deferred contract.
- **Source/test conflict.** `tests/unit/engine/p0-contracts-integrity.test.ts:139-170` expects a seller shortfall to write a `buyer_default:` marker and payable, but the shortfall branch in source (`marketing-contracts.ts:1373-1448`) writes standing, reputation and a scheduled lien, not an application marker. Either the test is stale or the write is missing; runtime was not re-probed.

## How to fix

- Record the actual settled price (and any sample override) on the contract/receipt.
- Either implement buyer nonpayment (a writer for `buyer_default:`) or remove the dead haircut path and its reads.
- Reconcile the `p0-contracts-integrity` expectation with the source.

## Evidence

- Source symbols: `settleDueForwardContracts`, `sellSpotLot`, `settleDueCollections`.
- Live-caller chain: `createMarketSystem` (`market-system.ts:551`) -> `settleDueForwardContracts` (`marketing-contracts.ts:831`) -> `sellSpotLot` (`:1262`) / deferred-payment collection (`:853-921`).
- No dispatcher probe was run.
