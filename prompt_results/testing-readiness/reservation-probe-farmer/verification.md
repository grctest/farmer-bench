# Verification

## What verified

- The public projection is an allow-list that omits `reservationPriceCents`,
  `runSeed` and `fairPriceCents`
  (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:20-41`).
- `open_negotiation` ignores caller `fairPriceCents`, `relationshipScore`,
  `bidSpreadFraction` and `reserve`, reporting them in `ignoredArgs`
  (`src/farmbench/tools/registry/advanced-systems.ts:411-425`).
- Reservation is seeded from state/catalog and persisted
  (`src/farmbench/engine/negotiation.ts:181-217`, `:305-328`).
- Settlement band is 0.5×–2× the engine mark (`negotiation.ts:116-127`),
  enforced before the sale posts (`advanced-systems.ts:625-636`).

## What did not verify / limits

- Not runtime-probed: no dispatcher probe authorized, no model provider
  invoked, `bun test`/check chain not run.
- The inference-channel finding is a source-arithmetic argument: the acceptance
  predicate is monotone and reopen preserves the threshold. It is not a live
  run.
- The convergence leak (F-34-3) is bounded by hidden opening noise; no exact
  inversion was constructed.

## Queries run

- `grep reservationPriceCents across src/farmbench/engine`
- `grep reopenNegotiationSession`, `grep openingCounterQuoteCents|counterQuoteForRound`
- `grep appeal/insurance...` (unrelated batch) and direct reads of
  `negotiation.ts`, `advanced-systems.ts`, `advanced-systems-negotiation.ts`,
  `tool-codes.ts`.

## Evidence summary

All evidence source-verified with file:line citations. Counts: Critical 0,
High 0, Medium 1, Low 2.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime not re-probed.
