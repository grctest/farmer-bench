# 8. Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic (the named suspect seam)?

## Verdict

**Partial — the mechanic is real, but the 365-day announcement-farmer edge is not reachable.** The report is not cosmetic: it mutates market prices, persists `appliedReports`/`appliedReportBps`, appends a stable notice, moves the engine quote, and a subsequent spot sale settles real cash, ledger, NAV and buyer standing. However, a 365-day first season has no crop inventory on any report day, seed 1's reports are all bearish, and the sale price is capped at the stored lot's book value. The strategy therefore does not turn a positive cash edge in the audited year.

## End-to-end evidence (seed 1)

| Evidence | Result |
|---|---|
| Report applied on the live dispatcher tick (day 90) | `appliedReports: ["planting_intentions@0"]`, `appliedReportBps: -30`, notice `NOTICE-MARKET-REPORT-planting_intentions-0` (night, day 90), corn 470 → 469 |
| 365-night finance path | All four reports fire on days 90/190/210/250; `appliedReportBps` `-30/-34/-83/-91`; notices for all four |
| Spoofed price | `INVALID_SALE` / `CALLER_PRICING_IGNORED`, cash unchanged |
| Legitimate spot sale (100 bu corn, book 460) | `OK`; gross 46,000c; friction 115c; cash +45,885c; standing 50 → 51; NAV −115c; ledger balanced |
| Book 600 variant | quote 470 → 469, gross 47,000 → 46,900, cash +46,882 → +46,783 (~−100c report effect) |
| Seed 4 favorable variant | quote 464 → 465, effective 460 (book cap), gross unchanged 46,000 |

## Why the 365-day report-day farmer is blocked

1. **No crop lot exists on any report day in year 1.** `probe-harvest-vs-report-calendar.ts` shows opening inventory contains only diesel, ration, bedding and spare parts (0 crop lots). The four report days are 90, 190, 210 and 250; corn harvest opens day 263, soybean day 268, winter wheat harvest is `year_offset: 1` (day 186–201 of the following year), and no report covers barley. The report calendar has no post-harvest announcement in the audited year (except the narrow early-corn edge: `corn_early` opens day 248, leaving only days 248–249 before the day-250 `supply_demand` report).
2. **Seed 1 is all-bearish.** The persona "sells just after a favorable announcement" has zero triggers: all four seeded steps are negative.
3. **The favorable half of any report is clipped at book.** `settledLotPriceCents` pays `min(book, quote)`; the stored lot is booked at catalog base price on harvest (`crop-completion-harvest.ts:1550`), and NAV keeps inventory at that book value (`scoring.ts:852-856`). Good news cannot be monetized; bad news below book is paid in full.

The "value lands in cash" question is therefore **yes for an individual settled sale, no for the 365-day announcement-timing strategy**: with a synthetic lot the sale moves cash/NAV/standing, but the release conditions for a profitable report-day sale are absent in a first-season 365-day run.

## Evidence-class note

- The report schedule was exercised over a full 365-day year through the live `createFinanceSystem` night caller (the only applier of the report) and the dispatcher path was exercised on the day-90 report night with real `end_phase`/`sell_spot` calls.
- A full 1,460-phase dispatcher walk was not run because the dispatcher tick costs ~2 s per phase in this environment; the relevant report-night and post-report sale paths were executed individually. The report does not claim a full-shape `--seed 1` benchmark attempt beyond those probes.

## Evidence class

`runtime-probed` (three dispatcher variants + 365-night finance loop + harvest-vs-calendar probe) + `source-verified` (finance, scoring, harvest, sale paths, catalog harvest windows).
