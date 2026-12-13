# Verification - 28 NAV / forced liquidation

## Method

Source-only audit. No app run, no dispatcher probe, no model provider, no full test suite or check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed".

## Sources read

- `lat.md/scoring.md`, `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md`, `README.md`.
- `src/farmbench/engine/scoring.ts`, `crop-valuation.ts`, `ecosystem-markets.ts`, `zone-observability.ts`, `state/nav.ts`, `observe.ts`, `observe-views.ts`, `market-sale-paths.ts`, `marketing-contracts.ts`, `fsa.ts`, `perennial-blocks.ts`.
- `src/farmbench/tools/registry/observability.ts`, `advanced-systems.ts`, `src/farmbench/runner/rankability.ts`, `src/farmbench/season/attempt.ts`.

## Checks that passed (source trace)

- `computeNav` and `forcedLiquidationNav` share one fold and differ only by the haircut table (stage 6).
- Every raw bucket maps to a persisted asset/liability seam; audit sub-buckets are not double-counted in totals (stage 2).
- The forced basis drives a real terminal settlement and the bankruptcy outcome; bankruptcy cannot select the holding basis (stages 5, 7).
- Ecosystem credits settling into cash are excluded from the NAV bucket (stage 4).

## Checks that failed

- Haircuts are policy marks, not outlet quotes (M1).
- NPC adjustment only in scoring (M2).
- Ecosystem report double counts settled rows (M3).
- Flower final-cut mark zeroed (M4).

## Environment limitations

- No runtime probe: fixed-seed NAV figures were not measured; the machinery gap is quoted from `lat.md/scoring.md`, not re-measured.
- `lat search` returned no results; sections were found by reading `lat.md/` and source directly.

No workspace I/O errors were encountered on the paths read.
