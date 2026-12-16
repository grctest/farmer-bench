# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — Announcement has no cash or receivable leg

- **Where:** `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`
  (called from `src/farmbench/engine/finance-system.ts#createFinanceSystem`).
- **Observed:** the report step rewrites market prices and markers only. It
  posts no ledger entry, no receivable, and no buyer-standing move. Value is
  captured only if the agent subsequently calls `sell_spot` or a limit order
  fills. The prompt's claimed "announcement effect" is therefore indirect.
- **Fix:** keep settlement agent-driven (correct), but emit an actionable alert
  after a report with the applied bps and an enabling `sell_spot`/`place_limit_order`
  hint from `marketRhythmAlerts`, and include the current post-report quote.

## F2 (Low) — Rhythm seam is absent on raw engine states

- **Where:** `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight`
  (`if (state.extendedSystems?.marketRhythm === undefined) return state`).
- **Observed:** `src/farmbench/runner/dispatcher.ts#createSession` stamps the
  seam, so all session-backed runs (provider, scripted, human) get reports. A
  raw `createRun`/direct engine consumer silently loses the four steps. This is
  documented, but it makes hashes differ between raw and session runs.
- **Fix:** no change recommended (documented comparability rule); if raw runs
  should match, stamp in `facade.ts#createRun` behind an explicit run-config
  flag and regenerate goldens with the sanctioned scripts.

## F3 (Low) — No paired report-day counterfactual artifact

- **Where:** `docs/reference/scripted-year-baseline.json`;
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Observed:** the bounded step and persisted bps are auditable, but nothing
  committed proves a report-timed sale beats an untimed one.
- **Fix:** add a declarative paired lens (same state, arm A sells after the day-90
  step, arm B sells the prior close) and regenerate the reference with
  `bun run reference:year`.

## Non-findings (checked, no defect)

- Four fixed reports with bands: `MARKET_REPORTS`.
- Symmetric bounded step: `reportStepBps`.
- Once-per-year application and stable notice ids:
  `advanceMarketRhythmNight`, `appendBoundedMarketNotices`.
- Caller prices cannot settle a sale: `sellSpotLot`.
