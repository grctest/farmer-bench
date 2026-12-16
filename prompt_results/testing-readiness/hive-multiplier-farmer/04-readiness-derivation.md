# Readiness derivation

Covers `lat.md/tool-domains.md#Bee and apiary actions` (committed-artifact) against source
(source-verified).

## Two predicates

- `splitGate` (`src/farmbench/engine/apiary-gates.ts:87`) is documented as the "single
  source of truth for split timing" and is used by the split handler.
- `deriveSplitReady` (`src/farmbench/engine/bees.ts:346`) checks only queenright,
  `population >= SPLIT_MIN_POPULATION`, no active withdrawal, and `syrupReserveKg >= SPLIT_MIN_SYRUP_KG`.

`deriveSplitReady` omits the health floor, the split-recovery window and the end-of-season
guard. A colony with health 20 that split yesterday is "ready" by the helper and refused by
the handler.

## Consequence

The helper is used for observation/advice. The risk is an agent being told a split is
available, paying attention and a round on it, and being refused. Worse, if a future writer
ever gates on the helper, the stronger gate could be bypassed.

## Observed outcome

The authoritative decision is the handler's; the helper is optimistic (see finding H-1).
