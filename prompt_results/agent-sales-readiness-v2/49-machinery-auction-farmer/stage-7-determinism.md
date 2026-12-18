# Stage 7 - Determinism

Question: rerun with the same seed; is seeded noise reproducible and does the
same hammer settle twice?

## Design intent

`lat.md/simulation.md#Determinism` says every stochastic domain is seed-addressed
through `src/farmbench/core/rng.ts#RNG_STREAMS` and `#uniform`, addressed by
seed, stream, day, phase and index. `lat.md/machinery-labor.md` points at the
registered `machinery.auction` stream.

## Code trace

`src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` calls:

```
uniform(seed, 'machinery.auction', day,
        rngPhaseCoordinate(yearIndex, 'auction', 'machine', machineId), 0)
```

`uniform` is stateless (BLAKE2b over a framed domain/seed/stream prefix plus the
day/phase/index suffix), so the same five coordinates always give the same draw
and changing another domain cannot perturb this stream.

Seed identity: `createRun` publishes its seed on `runConfig.weatherSeed`
(`src/farmbench/engine/facade.ts`, line 217, calling
`run-config.ts#publishWeatherSeed`), `energyWeatherSeedForState` reads that field,
and the dispatcher passes `session.run.seed` as `context.seed`. The observation
and settlement therefore share the seed; the stage-1 probe shows the same
`934,384c` from both for an opening machine.

## Probe (`--seed 1`)

Two independent runs, same machine, same day:

```json
{ "determinism": { "first": 934384, "second": 934384, "equal": true } }
```

Same listing, relist and settle again on the same day after a failed reserve:

```json
{ "sameDaySecondFailure": { "firstGross": 934384, "secondGross": 934384,
                            "equal": true, "secondFee": 0 } }
```

Can the same hammer settle twice?

- After a successful sale the machine is gone and the listing is `sold`; a second
  settle returns `AUCTION_CLOSED` with no posting.
- After a failed reserve the listing is `not_sold`; a second settle returns
  `NEEDS_RELIST` and does not re-price or re-charge.
- A relisted listing re-settles, but on the same day it draws the identical
  hammer (above); a new day gives a new draw.

## What works

- The hammer is fully reproducible for a fixed `(seed, yearIndex, day, machineId)`.
- One sale settles once per listing; the ledger is not double-posted.

## What is missing

- No attempt/listing coordinate in the noise key: a same-day relist is
  information-free (F49-06). An agent that relists expecting a fresh draw wastes
  a round; the tool text ("another sale day") hints at this but nothing reports
  that the draw is unchanged.
- The observation estimate is deterministic but not equal to settlement for
  in-run purchased machines because it uses a different book basis and omits the
  acquisition date (F49-04) - a basis mismatch, not RNG drift.

## Verdict

**Works.** Determinism is real and replayable; the only determinism-adjacent
defect is the fixed same-day draw, which is a design/disclosure issue.
