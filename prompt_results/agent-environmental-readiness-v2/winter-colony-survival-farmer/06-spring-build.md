# Stage 6 - Spring build

What survives winter carrying into spring flow, splits and pollination.

Evidence: **source-verified** unless labelled. No runtime probe was run.

## What works

- Survivors keep their colony entries (population, health, queen state, honey,
  seams, placement) and are stamped with `springSurvivors`
  (bees.ts:1637-1641). Spring nectar flow uses the same `updateColony` path as
  the rest of the year (bees.ts:1291-1327).
- Pollination contracts settle on delivered colonies: a colony must be
  flowering-linked, have bloom overlap, and have `population > 0 && health > 0`
  (bees.ts:1712-1736). Contracts that named removed colonies are cancelled with
  deposit reversal (bees.ts:1890-1904).
- `manage_bees action=split` is gated by `splitGate`: queenright, population
  >= 10,000, health >= 50, outside withdrawal, >= 5 kg syrup and enough season
  (apiary-gates.ts:88-130; registry-livestock-bees-actions.ts:1003-1047,
  1090-1218). The daughter is queenless and must be requeened.
- `effectiveHives` weights health and placement for crop pollination
  (bees.ts:781-795).

## Gaps for an agent

- **A colony with any population counts as a full hive**: `effectiveHives`
  ignores population and contract delivery only checks `population > 0` -
  **N5, Medium**. A 100-bee survivor is a full hive per acre and a fulfilled
  contract colony.
- **Dead colonies persist** into spring and can be counted as survivors -
  **N9, Low**.
- `springSurvivors` is only consumed by the winter-risk band; there is no
  "expected splits this spring" planning number, and the split blockers are
  shown in the readout but the season cutoff is the only timing signal.
  Minor, folded into M2/N4.
- A `recovering` queen blocks splitting for up to 25 days (`splitGate` requires
  queenright, apiary-gates.ts:101-103) - part of **N6**.

## Verdict

**Functional**: surviving colonies do drive spring flow, splits and contract
fulfilment. The strength of a survivor is not, however, respected by the hive
credit - one bee counts the same as twenty thousand.
