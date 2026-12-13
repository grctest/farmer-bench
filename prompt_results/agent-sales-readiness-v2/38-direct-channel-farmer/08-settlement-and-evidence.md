# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed.** This audit is source-only (see
`verification.md`); no dispatcher probe or seeded year was executed.

## What the source shows

- **Inventory and cash settle through the shared spot writer.**
  The crop branch calls `sellSpotLot(...)` with the engine-derived price and
  `settlementAccount: 'cash'` (`src/farmbench/tools/registry/market-channels.ts:1258-1277`);
  `sellSpotLot` asserts the lot, price and quantity, reduces the lot and posts
  the sale (`src/farmbench/engine/markets.ts:940-1023`). The returned
  `sale.state` becomes `working` (`market-channels.ts:1278`) and
  `sale.revenueCents` is reported (`market-channels.ts:1365`).
- **Labour is a second real ledger entry** (`debit labor / credit cash`) with
  cash re-derived from the ledger (`market-channels.ts:1279-1305`).
- **Livestock settles through `sellLivestockProduct`** with the ordinary
  livestock gates, then a premium adjustment ledger entry
  (`market-channels.ts:1018-1061`).
- **Standing is persisted** under `marketSalePaths.counterpartyStanding`
  (`market-channels.ts:1104-1114`, `1321-1331`) and reputation moves through
  `recordBuyerSale` (`market-channels.ts:1118-1122`, `1335`;
  `src/farmbench/engine/buyer-standing.ts:179-184`).
- **Receivables are not used by this path**: the direct sale settles to
  `cash`, so the "receivable" leg of the evidence question does not apply.
- NAV is not written directly; it reads cash and lot values, so a settled sale
  moves NAV only through the cash/lot changes above.

## What is broken or missing

- **No settlement receipt to audit a direct sale.** The success payload has
  `revenueCents`, `priceCentsPerUnit`, `labourCents`, `standing` and
  `nextStanding` (`market-channels.ts:1339-1374`) but no ledger entry id and no
  reconciliation block (gross - labour = net), so an agent cannot prove the
  posted cash equals the quoted premium after the fact.
- **The premium and labour legs are separate entries from the sale entry**, so
  a crash between them (the code is synchronous here, but a future
  work-order/async split would expose it) could leave a sale without its
  premium or labour posting. There is no once-key/replay guard tying the three
  entries together.
- **Livestock premium is not state-derived from standing** (see
  `02-premium.md`), so the "standing-scaled" settlement claim is only true for
  crops.

## How to fix

1. Return `ledgerEntryIds`, `grossChannelRevenueCents`, `labourCents` and
   `netCents` in the sale payload, and add a `settlementReconciliation`
   (gross - labour - deliveryMissPenalty == cash delta).
2. Post the channel premium, sale and labour as one atomic settlement
   transaction (single `postLedgerEntry` with multiple lines) or add a
   settlement id used by all legs so a replay is idempotent.
3. Add a seeded direct-channel regression test that sells to `direct_csa` at
   two standing levels and asserts the cash delta follows
   `directSalePriceCents` minus `directLabourCostCents`.
