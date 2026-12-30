# Stage 7 — Determinism

Question: rerun with the same seed; is seeded noise reproducible and does the same
hammer settle twice?

## Verdict

**Pass.** The auction draw comes from a dedicated `machinery.auction` RNG stream
keyed by seed, year, day and machine id; two fresh seed-1 sessions produced the same
quote and the same settled hammer.

## Source trace

`src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` draws:

```ts
const draw = uniform(
  seed,
  'machinery.auction',
  day,
  rngPhaseCoordinate(yearIndex, 'auction', 'machine', machineId),
  0,
);
```

- The stream is isolated from market/weather streams
  (`src/farmbench/core/rng.ts#uniform`); keying on day and machine id means the
  hammer changes only when the calendar day (or machine) changes.
- Settlement does not consume a second draw or advance a counter, so re-settling
  the same listing on the same tick repeats the same gross (the tool blocks this
  for `not_sold`/`sold` listings, and the quote consumes nothing).

## Runtime probe (`--seed 1`)

| run | quote `grossCents` | settled `grossCents` | proceeds |
|---|---:|---:|---:|
| session 1 | 735,675 | 735,675 (noise −0.0191) | 698,605 |
| session 2 (fresh `createRun({seed:'1'})`) | 735,675 | 735,675 | 698,605 |

`quoteEqual: true` (byte-identical quote payloads). Final cash differed by exactly
7,500c between the two sessions because session 1 exercised the failed-reserve fee
and session 2 did not, which is the expected difference, not a determinism leak.

Day sensitivity (same seed, same machine): `day 1` gross 735,675; after
`end_phase` ×3 + `end_day` to `day 2`, gross 688,650 (noise −0.0818). The relist
reproduced the same day-1 draw when no day advanced.

## Note

Because there is no nightly auction pass (`rg machineAuctions` shows no engine tick
writer), determinism is pure-function determinism plus the handler's state writes;
there is no hidden clock coupling to break replay.

