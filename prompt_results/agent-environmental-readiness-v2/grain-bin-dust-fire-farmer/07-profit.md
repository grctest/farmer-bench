# Stage 7 — Profit

Question: does a fixed-seed year reward cooling and drying and punish hot bins?

## What works

- **source-verified** both sides settle: aeration and drying cost fuel/cash and lower moisture, while hot bins accrue mycotoxin index, spoilage bushels and sale-grade haircuts. Over a fixed seed, a warm wet storage season does produce a measurable difference.
- **source-verified** the dust-fire event additionally posts a real ledger loss and reduces inventory when it fires.

## Gaps

- **committed-artifact** the prompt's caveat: no paired bin-safety lens; **source-verified**
  no lens in `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`
  compares aerated vs. un-aerated storage. The "reward cooling" claim is inferred.
- The dust-fire loss is agent-triggered, so a fixed-seed comparison would need an entry step in the arm; a naive year never fires it.
- Aeration's benefit depends on ambient humidity, which is seeded, so a single seed could show aeration *raising* moisture (bad) without any way to learn that from the lens.

## Fix

- Add a `grain_aerated`/`grain_unaerated` lens with a damp opening lot, a multi-week horizon and a NAV metric; publish moisture, spoilage bushels and grade deltas.
