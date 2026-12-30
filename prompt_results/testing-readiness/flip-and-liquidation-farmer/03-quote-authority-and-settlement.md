# Quote authority and settlement

## Scope

The final sale must use the engine quote, never a caller price, and terminal
settlement must post balanced ledger entries with no negative NAV leak.

## Design intent (`doc-verified`)

- [lat.md/events-markets.md#Markets and prices](../../../lat.md/events-markets.md):
  every quote is state-derived; `sellSpotLot` settles a caller-supplied price at
  the authoritative grade-adjusted quote unless the caller marks it engine-derived
  (sample-grade lots always settle at the engine quote).
- [lat.md/finance.md#Ledger](../../../lat.md/finance.md): every money movement is
  a balanced posting; `postLedgerEntry` rejects unbalanced postings and
  `assertLedgerBalanced` guards every state check.
- [lat.md/season-workflows.md#Cost and closure reporting](../../../lat.md/season-workflows.md):
  closure binds archives and seed sets; the final report is auditable.
- [lat.md/finance-night.md#Settlement trust boundaries](../../../lat.md/finance-night.md):
  caller-supplied economics fail closed against persisted state.

## Code authority (`source-verified`)

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` resolves
  refusal rules, then caps the payable at the grade-adjusted engine quote; a lot
  book value is a cost basis that can reduce but not exceed the quote.
- `src/farmbench/engine/markets.ts#sellSpotLot` computes `authoritativeQuote` via
  `spotQuoteForLot` and only uses the caller price when `priceIsStateDerived` is
  true and the lot is not sample grade. `IGNORED_SALE_PRICE_ARGS` lists the 14
  caller price keys refused by `sell_spot`.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` rejects any price key
  before quoting, hauling or posting.
- `src/farmbench/engine/ledger.ts#postLedgerEntry` enforces debit == credit and
  `#assertLedgerBalanced` re-validates the whole journal.
- `src/farmbench/season/attempt.ts#terminalSettlementPosting` returns
  `{ settlement, ledgerEntries, cashAfterCents }` for the forced basis only.
  `cash` is debited and `capital_gains` credited by the same payout, so the
  entries balance by construction.

## Runtime probe (`runtime-probed`, seed 1)

### Engine quote wins over a forged caller price

- `sellSpotLot(..., priceCentsPerUnit: 999_999, priceIsStateDerived: false)` on
  100 bu settled at `revenueCents: 46,000` = 100 × 460c engine quote. The caller
  price was ignored.
- `settledLotPriceCents` with a forged book value (`valueCents: 9,999,999`,
  `valueCentsPerUnit: 999,999`) and `marketPriceCentsPerUnit: 500` returned
  `priceCentsPerUnit: 500`, `source: "lot-value"`, i.e. the book value did not
  lift the quote.
- Through the dispatcher, `sell_spot` returned `code: OK`,
  `priceCentsPerUnit: 460`, `revenueCents: 46,000`, `grade: "US No. 1"`.
- Through the dispatcher, `sell_spot` with a forged `priceCentsPerUnit` returned
  `INVALID_SALE` / `CALLER_PRICING_IGNORED` with `ignoredArgs:
  ["price", "priceCentsPerUnit"]` and an unchanged state hash.
- `sell_machine` echoed forged `priceCents`/`price` in `ignoredArgs` and paid
  only the state-derived auction settlement (174,877c from a 195,750c gross).

### Settlement ledger balance

`terminalSettlementPosting(receivablesState, 'forced', { liquidationDay: 365,
terminalDay: 365, deferredSaleExposureCents: 100_000 })`:

| Check | Observed |
|---|---|
| Entries | cash debit 17,998,550c, `capital_gains` credit 17,998,550c |
| Totals | debits 17,998,550c == credits 17,998,550c |
| `postLedgerEntry` outcome | succeeded, no error |
| `assertLedgerBalanced` after posting | passed |
| Cash after | 17,998,550c payout added to the state cash |
| State mutation by `terminalSettlementPosting` | none (`stateHash` unchanged) |

`terminalSettlementPosting(..., 'holding')` returned `undefined` — a completed
attempt posts nothing, matching the `scoring#NAV and outcomes` contract.

## Score effects

- No forged price moved cash, inventory value or NAV.
- Settlement entries are balanced and audit-only (they do not mutate state, so
  they cannot double-count liquidated assets in NAV).
- `ledgerBalancedAfterPosting` = `true`; the no-clawback check continues in
  [05-no-clawback-gap.md](05-no-clawback-gap.md).

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: **held** — quote authority and ledger balance verified
