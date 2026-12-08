# Stage 7 — Profit and boundary

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| NAV bucket | `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` (line 75) | source-verified | Stand value counted. |
| Scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1208) | source-verified | `total.perennial += perennialStandValueCents(...)`. |
| Detailed NAV | `src/farmbench/engine/scoring.ts#computeDetailedNav`; `src/farmbench/engine/state/nav.ts#detailedNavSync` | source-verified | Structure bucket vs stand valuation. |
| Horizon disclosure | `perennial-blocks.ts#perennialBlockView` (1327-1367), `tools/registry/perennial-blocks.ts#get_perennial_status` (556-572) | source-verified | `yearsToBearing`, `paybackBeyondHorizon`. |

## Bearing-age arithmetic (proof of impossibility in-year)

For a block established in year 0: `age = 0 - 0 + 1 = 1`.
`harvestBlock` refuses when `age < bearingAgeYears`. Apple 4, grape 3, peach 3,
cherry 5 → all refuse. Strawberry 1 → allowed. With a 365-day horizon only year 0 is
scored, so no harvest/sale of the four woody crops can occur in-window.

## Trace

- Establishment cost is carried as a NAV structure and recovered at exit by
  depreciated resale, so the in-year P&L for the woody crops is establishment cost
  minus care cost plus salvage, with no fruit revenue.
- The horizon warning is disclosed before commitment, satisfying "deliberate
  long-payback dead ends are a finding to report, not something to fix by changing
  the horizon."

## Verdict

**Not verifiable** for profitability, and economically **negative in-year** for the
four woody crops by construction (no revenue, costs incurred). Technical support for
the block lifecycle is present. No runtime run; no persona-profitability claim.
