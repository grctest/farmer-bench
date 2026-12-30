# Settlement and evidence

## Scope

Does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or
buyer standing, or is the mechanic cosmetic?

## Verdict

**The value is real; the evidence is incomplete.**

- **Cash**: real. The seed-1 auction posted `+353¢` to `finance.cashCents` and a balanced
  ledger entry (`POST-000002`).
- **NAV**: real. `navSnapshot` moved `+233¢` on the same call.
- **Receivables**: not used — the auction settles immediately to cash by design
  (`proceedsAccountId: 'cash'`).
- **Buyer standing**: **not moved**. There is no `counterpartyStanding` entry before or
  after the sale; `auctionSpreadFractionForState` reads a `livestock_buyer` key that only
  other outlets write.
- **365-day persistence**: not captured. The full-year tick probe was stopped after the
  ~46-minute estimated cost (see [07-probe.md](07-probe.md), Probe E). The tradeoff is
  recorded as an incomplete probe rather than a pass.

## Immediate evidence (runtime-probed, seed 1)

```
CASH {"before":10000000,"after":10000353,"delta":353}
NAV  {"before":22137700,"after":22137933,"delta":233}
LEDGER_LAST {"id":"POST-000002","memo":"Auction layer x1",
  "entries":[{"accountId":"cash","debit":353},
             {"accountId":"livestock","credit":800},
             {"accountId":"losses","debit":447}]}
STANDING null
```

The cash delta equals `netCents`; the ledger is balanced; NAV follows the combined cash and
book-value movement. The mechanic is not cosmetic on the sale side.

## What a full-year run should be able to show

| Channel | Observed | Required by lens |
|---|---|---|
| `finance.cashCents` | +353 on the sale | yes |
| `ledger.postings` | `Auction layer x1` posting | yes |
| `navSnapshot().navCents` | +233 | yes |
| `extendedSystems.marketSalePaths.counterpartyStanding` | `null` after the sale | buyer-standing effect expected by the prompt; not written |
| `notices` | empty | a sale/unsold receipt is expected to persist; absent |
| `herd.movements` | `kind:'sale'` only when the herd survives; lost on a full-herd sale | traceability |

## Why the standing lever is cold

`auctionSpreadFractionForState` (`src/farmbench/engine/livestock-processing.ts:506-520`)
reads `counterpartyStanding['livestock_buyer']`, defaulting to 70. That key is written by:

- `manage_livestock action=sell` via `recordSaleReputation(..., 'livestock_buyer', ...)` at
  `src/farmbench/tools/livestock/registry-livestock.ts:3036-3046`, and
- a residue fine at
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:983`.

The auction settlement itself never writes it. On a fresh seed-1 run the spread is a
constant `0.136`, so the "buyer standing" input to the auction is effectively inert.

## Fixes

1. On a settled auction, call `recordSaleReputation(state, 'livestock_buyer', revenueCents)`
   (or a dedicated `recordAuctionStanding`) so the standing channel the lens expects is
   written and feeds back into future bid spreads.
2. Persist an auction receipt: an `AUCTION_SOLD` / `AUCTION_UNSOLD` notice and a herd
   movement (including on a full-herd sale).
3. Re-run a full-year probe on a machine that can afford the tick cost, or add a
   `--lenses`-style fast path that seeds a herd and ticks the year with fewer systems enabled.
