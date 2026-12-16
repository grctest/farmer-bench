# Stage 2 — Accumulation

Question: does `PARASITE_GAIN_PER_GRAZE_DAY` raise the persisted load from real graze days?

## What works

- **source-verified** `PARASITE_GAIN_PER_GRAZE_DAY` is 0.05, and `grazePaddock` writes `parasiteLoad = min(1, load + 0.05 × demand.days)` on the paddock record, so a graze bout raises the persisted load.
- **source-verified** the cap is 1, so load is a bounded 0..1 share that `parasiteLoadForHerd` clamps again.
- **source-verified** the gain is on the real graze path with rest/residual gates (a non-recovered paddock is refused).

## Gaps

- **committed-artifact** the prompt notes the gain uses *planned* animal-days (the demand calculation) rather than actual consumption; residual-limited intake can consume less forage than planned while the load still rises by the planned days.
- The gain ignores stocking density, species, and herd size beyond days.

## Fix

- `src/farmbench/engine/grazing.ts#grazePaddock`: accrue from actual consumed forage/head-days (the same numbers the feed return uses), and scale by stocking density.
