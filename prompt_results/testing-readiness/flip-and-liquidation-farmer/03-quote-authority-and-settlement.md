# Quote authority, settlement and reconciliation

## Intent

- `lat.md/events-markets.md#Markets and prices`: "Every quote is state-derived
  and can be re-read by settlement, observation, and tools without
  recomputation drift"; `sellSpotLot` settles at the authoritative
  grade-adjusted quote.
- `lat.md/scoring.md#NAV and outcomes`: `terminalSettlementPayout` settles the
  final basis; `terminalSettlementPosting` is the live posting path.
- `lat.md/finance.md#Ledger`: every money movement is a balanced posting, and
  `assertLedgerBalanced` guards every state check.

## Quote authority

- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
  (`market-sale-paths.ts:476-718`) takes the engine market price
  (`marketPriceCentsPerUnit`), applies grade and crop-quality refusals, caps a
  lot's book value at the quote (finished goods excepted), and then applies
  counterparty terms. Its input type (`408-451`) has **no caller price field**.
  A runtime call with extra `priceCents`/`salePriceCents` properties returned
  the market-derived 500c (`runtime-probed`).
- `sell_spot` obtains `unitPrice` from the market and rejects caller price
  arguments with `INVALID_SALE` / `CALLER_PRICING_IGNORED` before quoting
  (`markets-tool-sell-spot.ts:249-261`), then settles the graded lot through
  `sellSpotLot` with the engine-derived `effectivePrice`
  (`667-674`, `757-785`). The result reports both `priceCentsPerUnit`
  (the quote) and `effectivePriceCentsPerUnit` (`909-919`).
- Tool-layer friction (spread + fee + slippage) is posted as its own balanced
  marketing/cash entry after settlement (`793-825`).

## Terminal settlement

- `terminalSettlementPayout` (`scoring.ts:1702-1759`):
  - liquidation = `forcedLiquidationBreakdown(state)`;
  - clawback = 20% of deferred-sale exposure (`1597-1608`);
  - accrued liabilities = one year of interest on every term loan
    (`1614-1620`);
  - gross = liquidation.total - clawback - accrued;
  - `payout = max(0, min(gross, residualAssets))`, and zero when the
    liquidation day is outside the window (`1626-1646`, `1714-1748`).
- `terminalSettlementPosting` (`season/attempt.ts:197-229`) returns the
  settlement, balanced `cash` debit / `capital_gains` credit entries and
  `cashAfterCents`, and only on the forced basis. It is evidence; it does not
  mutate the scored run.
- `assertLedgerBalanced` (`ledger.ts:438-479`) checks global account totals,
  every posting's debits = credits, and once-key uniqueness.
  `postLedgerEntry` refuses an unbalanced posting in the first place
  (`ledger.ts:175-191`).

## The clawback gap

`scoreFarmRun`'s forced terminal mark is the haircut table alone; it does not
subtract the 20% deferred-sale clawback or the accrued term-loan interest that
`terminalSettlementPayout` applies. A run holding deferred-sale receivables is
therefore scored at par in the forced basis while the settlement path would pay
less. Both artifacts are documented and consistent internally, but the score
card carries no field showing the difference. See F1.

## Assessment

- Final sale uses the engine quote: **holds**.
- Caller price rejected/ignored: **holds**.
- Terminal posting balances once: **holds** (`payout > 0` builds one balanced
  pair; zero payout posts nothing).
- Cash/receivables reconcile after the haircut: **partially** - the score and
  the settlement use different deductions (F1).
- Ledger remains balanced: **holds**.
