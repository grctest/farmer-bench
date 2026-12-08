# Findings and fixes — report-day-announcement farmer

Ranked Critical / High / Medium / Low. No runtime probes were run.

---

## F02-1 (High -> Medium) — Report step is discarded by the next evening close

- **Severity:** High -> Medium (partial mechanic: the step is tradable for a full day)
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
- **Re-verified:** `advanceMarketRhythmNight` still multiplies `pricesCents` and records a
  close without touching `basePricesCents` (`market-rhythm.ts:103-113`);
  `stepMarketPrices` reads `basePricesCents ?? pricesCents` and rewrites both
  (`markets.ts:534`, `:566-571`) (source-verified).
- **Re-grade High -> Medium:** the step is applied at Night and survives the whole next
  morning/afternoon (the stepper is a no-op outside evening, `markets.ts:511-514`), so `M/A/E`
  sale outlets can still transact at the bumped quote for about a day; the capability is
  transient, not dead. The doc already describes "timed information risk" applied "to the
  existing market prices" (`lat.md/events-markets.md:51-53`), which weakens the "materially
  misleading" argument.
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
- **Re-verified:** `advanceMarketRhythmNight` is called from the finance Night
  path (`finance-system.ts:152`, `:199`), after the evening market step
  (`market-system.ts:341-347`) (source-verified).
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
- **Re-verified:** default `bandBps = 200` still at `market-rhythm.ts:64`; the live caller passes
  `report.bandBps` (`:98`) (source-verified).
- **Exact fix:** make `bandBps` required, or resolve it from `MARKET_REPORTS`
  by `reportId` when omitted.
- **Positive regression:** calling with `reportId: 'planting_intentions'` and no
  band yields a step within ±90.
- **Negative regression:** an unknown `reportId` with no band is rejected.

---

## [INVALIDATED] F02-4 — Alert "due in N days" math ignores the year boundary

Invalidated: the filter's `reportOrdinal - now` and the message's `report.day - clock.day` are
algebraically identical because both ordinals use the same `state.clock.yearIndex`
(`market-rhythm.ts:193-204`); the filter requires `reportOrdinal >= now`, so a selected alert
can never print a negative or wrong count, and no report day (minimum 90) can cross the year
boundary inside the 7-day window.

- **Severity:** Low (invalidated)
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

## F02-5 (Medium -> Low) — Realization depends on a separate sale; no automatic cash/receivable

- **Severity:** Medium -> Low (documentation gap, not a broken mechanic)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/finance-system.ts#createFinanceSystem`
  (`finance-system.ts:142-208`).
- **Why it matters:** the prompt asks whether the finance system settles the
  announcement into cash/receivable. It does not; it only advances the price.
  Value lands only if the agent sells. The docs/observation should make that
  explicit so the agent does not expect an automatic posting.
- **Re-verified:** the Night path calls `advanceMarketRhythmNight` and posts no ledger entry for
  it (`finance-system.ts:199`); `lat.md/events-markets.md:53` already says the step applies to
  the existing market prices (source-verified).
- **Re-grade Medium -> Low:** a price is not cash and the documented path is indirect; what
  remains is making the `MARKET_REPORT` notice name affected crops and the `sell_spot` enabling
  tool.
- **Exact fix:** document the indirect realization in
  `lat.md/events-markets.md#Market report rhythm`, and have the `MARKET_REPORT`
  notice include the affected crops and a `sell_spot` `enablingTool`.
- **Positive regression:** the notice contains `enablingTool: 'sell_spot'`.
- **Negative regression:** no ledger entry is posted by the report step alone.

---

## New findings (enhancement pass)

## NEW-01 — Night report step overwrites the report day's recorded evening close

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-rhythm.ts:110-113` calling
  `src/farmbench/engine/markets.ts:78-94` (`recordMarketClose`).
- **Why it matters:** the report step runs at Night after the evening close was already
  recorded, and `recordMarketClose` filters out the existing same-year/day record before pushing
  the new one. So `closeHistory` for the report day ends up holding the post-report price, not the
  price the market actually closed at; `forecastCalibrationReport` reads that history
  (`marketing-plan.ts:126-151`) and scores forecasts against the rewritten close.
- **Exact fix:** record the report-adjusted price under a distinct marker (e.g. append a record
  with a `source: 'report'` tag or keep the evening record and store the report delta separately)
  instead of replacing the close.
- **Positive regression:** after a report Night, the day's original evening close is still present
  and the report delta is separately auditable.
- **Negative regression:** calibration for the report day is unchanged when no report was applied.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| F02-1 | Corrected (High -> Medium) | `market-rhythm.ts:103-113`; `markets.ts:511-514`, `:534`, `:566-571` |
| F02-2 | Confirmed (Medium) | `finance-system.ts:152`, `:199`; `market-system.ts:341-347` |
| F02-3 | Confirmed (Low) | `market-rhythm.ts:60-68`, `:98` |
| F02-4 | Invalidated | `market-rhythm.ts:193-204` (same year-anchored difference in filter and message) |
| F02-5 | Corrected (Medium -> Low) | `finance-system.ts:199`; `lat.md/events-markets.md:53` |
| NEW-01 | New (Low) | `market-rhythm.ts:110-113`; `markets.ts:78-94`; `marketing-plan.ts:126-151` |

Counts: confirmed 2, corrected 2, invalidated 1, superseded 0, needs-runtime 0, new 1.
Severity after the pass: Critical 0, High 0, Medium 2, Low 3. All evidence is source-verified;
runtime not re-probed.
