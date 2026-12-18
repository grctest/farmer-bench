# Stage 6 — Payback

Question: does energy capital genuinely pay back over a season?

## What works

- **source-verified** `energyPaybackYears(technology, site?, conditionPct?)`
  (`src/farmbench/engine/diversified-enterprises.ts:384-425`) now prices a settled site's metered
  `lastSettledKwhGenerated` through the same floor/buy/export formula as settlement, scaling by the
  current vs. settled condition; an unmetered site falls back to the published per-acre advisory.
  Pinned by `tests/unit/engine/diversified-enterprises.test.ts:117-156`. [source-verified + committed-artifact]
- **source-verified** `energyNavDeltaCentsPerAcre` (lines 427–443) and the conversion result
  (`navDeltaCents`, line 835) publish the one-season NAV delta; `energyEconomics` on
  `get_enterprise_status` publishes both figures per technology.

## Gaps

- **No caller passes a site** (F2): `get_enterprise_status` (`diversification.ts:458`) and the
  conversion result (`diversified-enterprises.ts:834`) both call `energyPaybackYears(technology)`, so
  the agent still sees the flat 7.5-year solar / 8.75-year wind advisory.
- **Payback cannot complete in the scored horizon** (N1): 7.5 years against a 365-day run, and the
  structure's 60% resale basis plus the 10% decommission payable make the one-season NAV delta
  −330,000c/acre even after a perfect settlement. `energyNavDeltaCentsPerAcre` books one year of revenue
  against full capital with no terminal-value treatment beyond the 60% resale.
- Payback does not account for the decommission liability or the resale mark, so it overstates the
  investor's actual recovery.

## Fix

- `diversification.ts:476-504`: pass each site and its condition to `energyPaybackYears` and label the
  basis (`metered` vs `advisory`).
- `energyPaybackYears`: include resale and decommission in the recovery (or publish a separate
  `netPaybackYears`), and document the multi-year horizon in the tool output.
- Recalibrate the one-season economics so the persona is not guaranteed to lose NAV (see N1).
