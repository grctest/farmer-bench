# Stage 2 - Accumulation

Does `PARASITE_GAIN_PER_GRAZE_DAY` raise the persisted load from real graze days?

**Verdict: YES for persistence, WEAK on "real graze days".**

## Source path

`src/farmbench/engine/grazing.ts#grazePaddock` (lines 243-308):

```
parasiteLoad: Math.min(1, paddock.parasiteLoad + PARASITE_GAIN_PER_GRAZE_DAY * demand.days)
```

with `PARASITE_GAIN_PER_GRAZE_DAY = 0.05` (line 112). The caller persists the result:

- `rotate_pasture` in `src/farmbench/tools/registry/housing.ts` (lines 721-747) rounds and
  stores `parasiteLoad` on the destination paddock, sets the herd's `paddockId` to it, and
  rests the vacated paddock;
- `graze_paddock` (lines 914-953) does the same multi-day bout;
- `assertPaddock` (lines 206-227) validates finite, non-negative, and at most 1.

## What works

- The load is real persisted state, clamped to 1, validated by the paddock invariant, and
  visible in the readout.
- The herd is assigned to the grazed paddock, so the load can reach the herd tick.
- Overgrazing does not change the parasite gain (it is purely days-based), which is at least
  deterministic.

## What is weak

- The gain uses the **requested** `demand.days`, not actual animal-days or intake. A bout
  with `head: 0` or zero standing forage still adds `0.05 * days`, and a partial take adds
  the same as a full one (GRL-02). The doc says load climbs when overgrazed, but the code
  does not tie it to the take.
- There is no per-species or per-stocking-density multiplier; 100 sheep and 1 sheep on the
  same paddock for the same days add the same load.
- The load is capped at 1, where `intakeFactor` bottoms at 0.75 and the health penalty at
  0.3/day; further grazing adds nothing.

## References

- Design intent: `lat.md/livestock-systems.md#Housing and grazing`,
  `lat.md/environmental-systems.md`.
- Source: `src/farmbench/engine/grazing.ts#PARASITE_GAIN_PER_GRAZE_DAY`,
  `src/farmbench/engine/grazing.ts#grazePaddock`.
