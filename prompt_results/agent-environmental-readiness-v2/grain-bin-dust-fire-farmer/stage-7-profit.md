# Stage 7 - Profit: does a fixed-seed year reward cooling and drying?

## What works (source-verified)

- The avoidable loss is real and priced: a high-risk entry costs 10% of value plus 2% of bushels
  and a smoke grade, while aeration costs only fan power and lowers risk by drying and clearing
  the wet clock; drying reprices the lot upward on grade retention
  (`src/farmbench/engine/bin-entry.ts#recordBinEntry`, `src/farmbench/engine/drying.ts`).
- The grade cap at sale means spoilage also reduces revenue, not just book value.
- A paired lens is registered for this prompt:
  `lotLens('grain-bin-dust-fire-farmer', 'grain lot value', {120k, US No.1}, {30k,
  smoke_damaged}, ['safe-bin','dust-fire'])`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`).

## What is broken or missing

- **The paired lens prices lot value/grade, not the drying/cooling decision.** No counterfactual
  runs "aerate/dry" vs "do nothing" on the same seed, so the profit claim is not evidenced by the
  machinery that exists.
- **The loss is agent-optional.** With no spontaneous Night fire (Stage 4), a neglectful agent
  that never enters a bin never pays; the punishment is entirely a consequence of choosing to
  enter. That inverts the lens: careless entry is punished, neglectful non-entry is free.
- Mycotoxin risk can dock a sale even without any fire, so the score has a second, indirect
  economic path that is not reconciled with the dust-fire loss.

## How to fix

1. Add a paired driver/test: same seed, aerate-and-dry vs ignore; assert terminal NAV/cash and
   final lot grades favour the active arm.
2. Make hot grain convert to spoilage/fire at Night so neglect is costly (Stage 4).
3. Reconcile the mycotoxin grade cap with the dust-fire loss in one settlement report.
