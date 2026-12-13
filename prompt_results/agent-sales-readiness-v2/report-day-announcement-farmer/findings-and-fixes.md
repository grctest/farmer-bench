# Findings and fixes - report-day-announcement farmer

Ranked Critical / High / Medium / Low. All findings are source-verified; no runtime probes were run. Line numbers are from this checkout.

Summary: Critical 0 / High 0 / Medium 0 / Low 5.
Resolved in current source and not re-reported: **F02-1** (the report step now updates `basePricesCents` as well as `pricesCents`, `market-rhythm.ts:217-237`) and **F02-3** (the band now defaults from `MARKET_REPORTS` and an unknown report throws, `market-rhythm.ts:71-86`). **F02-4** remains invalidated (same year-anchored arithmetic in filter and message).

## F02-2

- **Severity: Low**
- **Title: the report is applied at Night after the report day's evening close**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/finance-system.ts:199` (rhythm pass) versus `src/farmbench/engine/market-system.ts:472-478` (evening close).
- **Why it matters:** the close is computed first, then the announcement reprices, so the effect is first visible and tradable the following morning. That shortens the capture window and makes the "report-day" reaction impossible on the day itself.
- **Exact fix:** apply due reports in the evening before the close (or at the start of the report day), or document the deliberate post-close timing and expose `nextReportAt` so the agent can plan.
- **Positive regression:** on a report day, the close recorded in `closeHistory` already contains the report bps.
- **Negative regression:** each report is still applied exactly once per year.

## F02-5

- **Severity: Low**
- **Title: realization depends on a separate sale and the notice names neither the crops nor the sale tool**
- **Evidence class: source-verified**
- **Location:** `market-rhythm.ts:256-263` (`MARKET_REPORT` notice), `observe-alerts.ts:3836` (maps the code to `get_input_market`).
- **Why it matters:** the report step posts no cash; value lands only if the agent sells. The notice gives a bps figure but not the affected crops or a `sell_spot` pointer, so acting on it requires a second read.
- **Exact fix:** include the affected crop ids and `enablingTool: 'sell_spot'` in the notice message/data (or a structured field), and state the indirect realization in `lat.md/events-markets.md#Market report rhythm`.
- **Positive regression:** the notice for a corn/soybean report names both crops and `sell_spot`.
- **Negative regression:** the report step alone still posts no ledger entry.

## NEW-01

- **Severity: Low**
- **Title: the report step overwrites the report day's recorded evening close**
- **Evidence class: source-verified**
- **Location:** `market-rhythm.ts:234-237` calling `markets.ts#recordMarketClose` (79-96), which filters the same year/day before pushing.
- **Why it matters:** the market system already recorded the day's close; the rhythm pass replaces it with the post-report price. `marketing-plan.ts#cachedPriceResolver` (127-151) reads that history, so forecast calibration for a report day is scored against the rewritten price instead of the printed close.
- **Exact fix:** keep the evening record and store the report delta separately (e.g. an appended record tagged `source: 'report'`, or a `reportBps` field on the existing record).
- **Positive regression:** after a report Night the day's original close is still present and the delta is separately auditable.
- **Negative regression:** a day with no report has an unchanged history.

## RD-04

- **Severity: Low**
- **Title: report bands and the schedule are provisional literals with no calibration provenance, and the table is not day-sorted**
- **Evidence class: source-verified**
- **Location:** `market-rhythm.ts#MARKET_REPORTS` (21-36).
- **Why it matters:** the bands (90/120/140/180 bps) drive the whole tradable announcement but are described only as provisional; they are not in `SOURCE_REGISTER`/`CALIBRATION_BANDS`, so an agent cannot audit them. The array is declared 90,190,250,210, which is a trap for positional consumers.
- **Exact fix:** register the bands as provisional constants with source rows, and sort the table by day (or document that it is id-ordered).
- **Positive regression:** the calendar tool prints the reports in ascending day order.
- **Negative regression:** `advanceMarketRhythmNight` applies the same reports on the same days regardless of array order.

## RD-05

- **Severity: Low**
- **Title: rhythm status is not exposed by `manage_markets`; the observation carries only the raw seam**
- **Evidence class: source-verified**
- **Location:** `tools/registry/market-rhythm.ts` switch (63-271) has enable/calendar/bid/weight, no status; `observe-views.ts:4746,5160` publishes `{appliedReports, appliedReportBps}` without `enabled`/`nextReport`.
- **Why it matters:** the agent must know to call `get_input_market` to see whether rhythm is on and when the next report is; the observation slice does not answer either question.
- **Exact fix:** add a `status` action returning `marketRhythmStatus(state)`, and project the same status (not the raw seam) into the observation tail.
- **Positive regression:** `manage_markets action=status` returns `enabled`, `nextReport` and the applied list.
- **Negative regression:** a run without the seam reports `enabled: false` with no invented next report.
