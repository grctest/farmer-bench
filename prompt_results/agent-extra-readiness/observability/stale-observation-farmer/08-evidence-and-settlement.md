# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that freshness is
distinguishable, or is the mechanic cosmetic?

No 365-day run was performed: the batch rules forbid dispatcher probes and
source-only audits must not run the app, so every runtime statement here is
*not re-probed*.

## What the source supports

- **Determinism**: imagery values are drawn with `normal(seed, 'imagery',
  clock.day, phase, index, ...)` on the dedicated stream
  (`src/farmbench/engine/imagery.ts:160-192`,
  `src/farmbench/core/rng.ts:73`), so the same seed/day/field reproduces the
  same reading.
- **Distinguishability**: `get_imagery_status` per order publishes
  `expiresAt`, `daysToExpiry`, `fresh` and `advice`
  (`src/farmbench/tools/registry/imagery.ts:88-96`), and the observation
  carries the stale/expiring alerts (`observe-views.ts:4404`). Fresh and stale
  are therefore readable before acting, on the same inclusive boundary as
  `infoNotExpired`.
- **Real settlement**: a prescription writes VRI factors consumed by
  irrigation delivery (`water-rights.ts:1848`), not just a notice.
- **Cross-program evidence**: an unexpired current-year imagery order is
  accepted as evidence by ecosystem markets
  (`src/farmbench/engine/ecosystem-markets.ts:345-355`).

## What is cosmetic or fragile

- After 12 lifetime orders the refresh loop is dead (SO-01), so a long season
  cannot keep producing fresh readings.
- Severity labels do not rank stale above expiring (SO-02), so a truncating
  prompt cap can hide the unusable reading first.

## Verdict

**Not cosmetic, but not durable across a season.** Freshness is observable and
settles; the retained-order cap is the limit on a 365-day evidence chain.
