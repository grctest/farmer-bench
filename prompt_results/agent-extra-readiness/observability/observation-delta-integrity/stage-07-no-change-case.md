# Stage 7 - No-change case

Does an unchanged observation yield no deltas, and a new day the full view?

## What the source shows (verified)

- **New day:** `observationDelta` returns `current` (the full observation) when
  `previous` is null or year/day differ (`src/farmbench/engine/observe.ts:4008-4018`).
- **Unchanged, same day:** the finance block is empty, `changes` is empty and the
  count deltas are omitted, so the returned envelope carries only
  `yearIndex`, `day`, `phase`, `date`, `fromTick`, `toTick`
  (`observe.ts:4064-4090`).
- **Exception:** `noticesDropped` is copied as an absolute value whenever the
  current observation has it (`:4079-4081`), so a "no-change" delta can still
  contain a non-delta field. A consumer that treats every present key as a
  movement sees a spurious one.
- The envelope has no discriminant: both the full `Observation` and the
  `ObservationDelta` carry `yearIndex`/`day`/`phase`/`date`, so a consumer must
  test for `fields` to tell them apart (`observe.ts:2912-2944` vs `:2256-2345`).

## Notes

- Ties to **OD-02**: `noticesDropped` should be emitted as a delta (or always,
  including zero) rather than an absolute optional.

## Verdict

**Mostly correct:** a real no-change yields no change sets and a new day yields the full view, with one absolute field leaking into the delta envelope.
