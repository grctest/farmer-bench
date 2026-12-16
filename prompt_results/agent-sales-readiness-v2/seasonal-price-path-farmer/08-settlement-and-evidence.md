# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What the source shows

- `sellSpotLot` returns `state`, `revenueCents`, `grossRevenueCents`,
  `dryingFeeCents`, `paidQuantity` and shrink, and posts a balanced ledger entry
  to `cash` (or `receivables` for deferred sales) with `crop_sales` as the
  income leg. It updates `finance.cashCents` in the returned state.
- `market-system.ts` records buyer sales (`recordBuyerSale(next, 'elevator',
  sold.revenueCents)`) on limit fills, so buyer standing moves too.
- NAV reads inventory and cash through `src/farmbench/engine/scoring.ts#computeNav`,
  so a sale converts inventory value into cash at the quote and the difference
  reaches the score.
- The path is deterministic for a fixed seed (`systemSeed` + `markets` stream),
  so a pulse-timed sale is reproducible. There is no committed `--seed 1`
  pulse-timing artifact; the published reference year
  (`docs/reference/scripted-year-baseline.json`) records NAV/hashes but does not
  isolate this lens. No targeted probe was indispensable, so none was run.

## Verdict

**Works, evidence gap.** The effect is not cosmetic: it posts real cash and
standing. The unproven part is the magnitude calibration of the path (volatility
and peak days), not the wiring. A committed paired lens (sell at pulse vs. fixed
day) would make the timing edge auditable.

## Evidence

Source-verified: `markets.ts#sellSpotLot`, `market-system.ts#settleLimitOrdersNight`,
`scoring.ts` (NAV reads). Committed-artifact: `docs/reference/scripted-year-baseline.json`
(general reference, not this lens). Runtime-probed: none.
