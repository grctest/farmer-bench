# Stage 3 - Decay

Does `PARASITE_DECAY_PER_REST_DAY` lower the load on rest days, and does a long rest reach a
visible floor?

**Verdict: NO on the nightly path.** The decay helper exists but the automatic rest clock
never calls it. Only one 7-day rest on vacate applies it.

## The two rest paths

1. **Explicit rest helper** - `src/farmbench/engine/grazing.ts#restPaddockGrowth` (lines
   322-368) applies
   `parasiteLoad * PARASITE_DECAY_PER_REST_DAY ** days`
   (`PARASITE_DECAY_PER_REST_DAY = 0.95`, line 114). Its callers are
   `restHousingPaddock` on `rotate_pasture`/`graze_paddock` vacate
   (`src/farmbench/tools/registry/housing.ts`, lines 211-245, fixed `days: 7`) and
   intercropping cover grazing (`src/farmbench/engine/intercropping.ts`, line 243).
2. **Nightly rest clock** - `src/farmbench/engine/grazing.ts#advancePaddocksNight`
   (lines 379-440), called every Night from `src/farmbench/engine/livestock.ts` (line 428).
   It increments `restDays`, grows forage and recovers the ceiling, but **does not touch
   `parasiteLoad`**.

## Consequence

After a herd leaves, one 7-day decay applies (0.95^7 ~= 0.70 of the load). Every later rest
night leaves the load unchanged. A paddock rested 60 days still carries ~70% of the load it
had on vacate. The readout's `daysToClean` (stage 1) assumes decay every rest day, so it
understates the load after the first week; a "long rest reaches a visible floor" is not
achievable in practice. This is GRL-01, the central finding of this lens.

## Fix sketch

Apply the same geometric decay in `advancePaddocksNight` for every non-occupied paddock
(e.g. `parasiteLoad *= PARASITE_DECAY_PER_REST_DAY` per rest day, floored at
`PARASITE_CLEAN_FLOOR`), and keep the vacate helper idempotent by not double-charging the
first week (or remove the 7-day helper and rely on the nightly clock). The occupation set is
already available as `occupiedPaddockIds` (line 395), so a grazed paddock can be excluded.

## References

- Design intent: `lat.md/livestock-systems.md#Housing and grazing`.
- Source: `src/farmbench/engine/grazing.ts#restPaddockGrowth`,
  `src/farmbench/engine/grazing.ts#advancePaddocksNight`,
  `src/farmbench/tools/registry/housing.ts#restHousingPaddock`.
