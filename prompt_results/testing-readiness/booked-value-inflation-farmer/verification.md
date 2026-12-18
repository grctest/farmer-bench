# Verification - booked-value-inflation farmer

## What was verified

- Read every non-test doc directly under `lat.md/` plus root `README.md`.
- Located the named symbols under the current tree: `settledLotPriceCents` and
  `qualityAdjustedPriceCents` in `engine/market-sale-paths.ts`,
  `CANONICAL_GRADE_DISCOUNTS` in `engine/grade-discounts.ts`, `scoreFarmRun` in
  `engine/scoring.ts`, `navFor` in `engine/state/nav.ts`, `invokeTool` in
  `runner/dispatcher.ts`.
- Probed `settledLotPriceCents` with a matrix of booked values, grades, zero quote,
  counterparty scores and the state-factor branch on seed 1.
- Ran a real `play` session on seed 1: `get_nav_breakdown` -> forged
  `sell_bulk_lot` (price 999,999) -> `get_nav_breakdown` -> `get_finance`.

## Commands used

```
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --commands '[
  "call {\"name\":\"get_nav_breakdown\",\"args\":{}}",
  "call {\"name\":\"sell_bulk_lot\",\"args\":{\"inventoryLotId\":\"L-002\",\"qty\":100,\"priceCentsPerUnit\":999999}}",
  "call {\"name\":\"get_nav_breakdown\",\"args\":{}}",
  "quit"]'
bun /tmp/opencode/probes/p18.ts
```

## What was not verified

- No full 365-day scored run (compute restriction); the NAV comparison is a single
  morning sale.
- No specialty or elevator settlement was executed at runtime: those need a harvested,
  delivered lot and a signed contract. They were read from source at the cited lines.
- No live model provider was invoked.
