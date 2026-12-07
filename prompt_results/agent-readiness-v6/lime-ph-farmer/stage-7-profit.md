# Stage 7 -- Profit

Corrected-pH sufficiency and yield against spend across the season and a second application
cycle.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | settlement tools registered |
| Reachable | pass | market/ledger paths |
| Executed | pass | `postLedgerEntry`, `computeNav` callers exist |
| Effective | not verified | no run |
| Observable/recoverable | pass | price readouts |
| Settled/durable | pass (source) | ledger + NAV |
| Repeatable/economical | **not verifiable** | requires a 365-day run |

## Trace

- Staleness: `LIME_STALE_SEASONS = 3` (`soil-grading.ts:397`), horizon-scoped default
  `LIME_STALE_DAYS_WITHIN_HORIZON = 274` (`:408`), `PAYBACK_BEYOND_HORIZON` disclosure (`:462`).
- Yield channel: `phQualityFactor` (`soil.ts:737`), `limeStalenessYieldFactor` (`:508`).
- Settlement: `postLedgerEntry` (`ledger.ts`), `computeNav` (`scoring.ts`).
- Source symbol: `src/farmbench/engine/scoring.ts#computeNav`.
- Evidence class: **source-verified** for wiring; economic result **not verified**.

## Result

Not verifiable in a source-only audit. A three-season staleness window exceeds the 365-day
horizon; the code discloses this via `PAYBACK_BEYOND_HORIZON` rather than silently claiming
payback. Profitability is not established by source, seed 1, or the generic reference year.
