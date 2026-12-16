# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- The report step is persisted in `extendedSystems.marketRhythm.appliedReportBps`
  and `appliedReports`, so a replay can attribute each price move to a report.
- Each due report emits one `MARKET-REPORT-<id>-<year>` notice through
  `appendBoundedMarketNotices`, capped at `MARKET_NOTICE_DAILY_LIMIT` (24) per
  day; the id is stable so a Night replay cannot mint a twin.
- The repriced close is what `spotQuoteForLot` and `settleLimitOrdersNight`
  read, so a later sale realizes it in cash and buyer standing
  (`recordBuyerSale`). NAV sees the new price immediately through inventory
  marks.
- The four report days are all inside the 365-day horizon, so every report is
  reachable in a standard run. No committed paired report-timing artifact exists.

## Verdict

**Works, evidence gap.** Not cosmetic: the price change persists and settles on
sale. Missing evidence: no `--seed 1` artifact isolating "sell after report vs.
ignore the report". No targeted probe was indispensable, so none was run.

## Evidence

Source-verified: `engine/market-rhythm.ts#advanceMarketRhythmNight`,
`engine/market-system.ts#settleLimitOrdersNight`, `engine/finance-system.ts`.
Committed-artifact: `lat.md/events-markets.md` "Market report rhythm".
Runtime-probed: none.
