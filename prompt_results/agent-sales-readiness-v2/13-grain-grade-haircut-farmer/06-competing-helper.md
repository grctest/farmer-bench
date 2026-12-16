# Stage 6 — Competing helper

**Question:** prove whether the second grade helper is dead code; record its
live-caller chain or its absence.

## What the source shows

- `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents` live
  callers: `src/farmbench/tools/registry/logistics.ts` (import line 77, calls at
  ~1879, feeding `gradeDiscountCents` at ~1980 and ~2104). The alias
  `gradeDiscountCents` is re-exported by `public/engine.ts` and
  `public/engine-markets.ts`.
- `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` live
  callers: `#settledLotPriceCents` (line 572),
  `src/farmbench/engine/marketing-contracts.ts` (line 1253),
  `src/farmbench/tools/registry/markets.ts` (line 201, finished-good register
  price).
- `src/farmbench/engine/elevator.ts#gradeDiscountTableCents` (a table-only
  helper, not a price helper) is exported and used by `elevator.ts` itself and
  the public barrels.

## Verdict

**Neither helper is dead.** Both reach settlement through different outlets
(elevator ticket vs spot/contract/finished-good). The duplication is a rounding
risk, not dead code.

## Evidence

Source-verified: call sites above in `logistics.ts`, `markets.ts`,
`marketing-contracts.ts`, `market-sale-paths.ts`.
