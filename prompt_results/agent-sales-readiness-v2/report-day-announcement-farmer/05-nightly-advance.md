# 05 · Nightly advance — live caller, or optional and off by default?

**Verdict: PASS (live Night caller in finance system); window is one evening** `[source-verified]`

## Live caller chain

`createStandardSystems` → `createFinanceSystem(...)` (`engine/systems.ts:204-218`)
→ Night branch (`clock.phase === 'night'`, `engine/finance-system.ts:153-155`)
→ `advanceMarketRhythmNight(next, ctx.clock, ctx.seed)` at :201, after advice/
consultation/manure Night passes and before inventory carry + covenants
(order is ledger-hash-significant, header :5-8).

## Application semantics (`engine/market-rhythm.ts:83-134`)

- No-op unless rhythm stamped (stage 02) **and** `state.market` present (:88,95).
- Due = reports with `report.day === clock.day` not yet in `appliedReports`
  as `${id}@${yearIndex}` (:90-94) — applied at most once per report per year.
- Writes `pricesCents` only; `basePricesCents` is **not** updated. Consequence:
  the step is visible all next day (non-evening market ticks keep `pricesCents`),
  and the next evening `stepMarketPrices` recomputes from the unshocked base
  (`engine/markets.ts:500-504`), erasing the step. The tradable window is
  exactly: **report-day Night → next day's evening sale** (`sell_spot` is
  phase `E`). A `MARKET_REPORT` notice is appended per applied report (:122-132).
- Tick ordering within a day: markets system (evening close) runs before finance
  (`systems.ts:147,150` order list), so the step lands on top of that day's close.

## Silent-failure modes

1. Raw (non-session) runs: seam absent, whole pass is a no-op (F-02).
2. `state.market === undefined`: no-op even when stamped (:95) — tools fallback
   `createMarketState()` for reads but the Night pass does not create state.
3. Missed day: if a run skips the Night tick of the report day (no catch-up —
   due filter is exact-day equality), that year's report is lost silently.
   Score-relevant runs advance every phase, so this is LOW.
