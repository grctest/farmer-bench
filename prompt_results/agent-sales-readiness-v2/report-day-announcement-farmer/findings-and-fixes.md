# Findings and fixes — report-day-announcement farmer

Ranked Critical / High / Medium / Low. No runtime probes were run.

---

## F02-1 — Report step is discarded by the next evening close

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`
  (`market-rhythm.ts:103-113`) vs `src/farmbench/engine/markets.ts#stepMarketPrices`
  (`markets.ts:534`, `566-571`).
- **Why it matters:** the announcement effect is the entire edge of this
  persona, but it lives only in `pricesCents` while the price step recomputes
  from `basePricesCents`. One evening later the bump is gone. The agent can only
  capture it if it sells between the report Night and the next evening, and the
  effect never accumulates. Advertised capability is materially weaker than
  "report days move the price path".
- **Exact fix:** in `advanceMarketRhythmNight`, apply the bps to
  `market.basePricesCents` as well (or fold the step into the seasonal target
  used by `stepMarketPrices`), and persist the applied bps per report so the
  effect is auditable. If a transient shock is intended, rename/document it as
  such and record an expiry.
- **Positive regression:** after the day-90 report, the day-91 evening close
  retains the report bps (compare `basePricesCents` before/after).
- **Negative regression:** `appliedReports` still prevents a second application
  of the same `id@yearIndex`, and re-running the same seed yields the same close.

---

## F02-2 — Report is applied in Night, after the report day's close

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance-system.ts:199` (Night) vs
  `src/farmbench/engine/market-system.ts:341-347` (`stepMarketPrices` on evening).
- **Why it matters:** the day's evening close is computed before the report
  step is applied. The "announcement" therefore reprices after the close and is
  only visible to the agent the following morning, which is the opposite of a
  tradable announcement-day reaction and shortens the capture window.
- **Exact fix:** apply due reports in the evening before the close (or at the
  start of the report day), and expose a `nextReportAt` field so the agent can
  plan. Alternatively document the deliberate post-close timing and extend the
  effect's lifetime (see F02-1).
- **Positive regression:** on report day the close recorded in `closeHistory`
  already contains the report bps.
- **Negative regression:** a report is still applied exactly once per year.

---

## F02-3 — `reportStepBps` default band diverges from every published band

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-rhythm.ts#reportStepBps`
  (`market-rhythm.ts:60-68`).
- **Why it matters:** `bandBps = 200` default matches none of 90/120/180/140.
  Any caller that omits the band gets an out-of-contract magnitude while the
  docs claim bounded steps.
- **Exact fix:** make `bandBps` required, or resolve it from `MARKET_REPORTS`
  by `reportId` when omitted.
- **Positive regression:** calling with `reportId: 'planting_intentions'` and no
  band yields a step within ±90.
- **Negative regression:** an unknown `reportId` with no band is rejected.

---

## F02-4 — Alert "due in N days" math ignores the year boundary

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-rhythm.ts#marketRhythmAlerts`
  (`market-rhythm.ts:194-206`).
- **Why it matters:** the filter uses `state.clock.yearIndex * 365 + report.day`
  but the message prints `report.day - state.clock.day`, which can be negative
  or wrong late in the year even though the alert was selected as due.
- **Exact fix:** compute `daysUntil = reportOrdinal - now` once and use it in
  both the filter and the message.
- **Positive regression:** on day 85 the planting-intentions alert reads
  "due in 5 day(s)".
- **Negative regression:** no alert is emitted after the report is applied.

---

## F02-5 — Realization depends on a separate sale; no automatic cash/receivable

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance-system.ts#createFinanceSystem`
  (`finance-system.ts:142-208`).
- **Why it matters:** the prompt asks whether the finance system settles the
  announcement into cash/receivable. It does not; it only advances the price.
  Value lands only if the agent sells. The docs/observation should make that
  explicit so the agent does not expect an automatic posting.
- **Exact fix:** document the indirect realization in
  `lat.md/events-markets.md#Market report rhythm`, and have the `MARKET_REPORT`
  notice include the affected crops and a `sell_spot` `enablingTool`.
- **Positive regression:** the notice contains `enablingTool: 'sell_spot'`.
- **Negative regression:** no ledger entry is posted by the report step alone.
