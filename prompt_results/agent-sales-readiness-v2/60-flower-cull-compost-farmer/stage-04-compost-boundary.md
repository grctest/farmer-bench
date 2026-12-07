# Stage 4 - Compost boundary

Can flower cull be used as feedstock for `buildCompostPile`, and is finished mass bounded by
`COMPOST_FINISHED_SHARE`?

## Gate verdict

**Missing/dead for flowers.** Compost is bounded and real, but only for herd manure.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Constants | 3 turns, 60 cure days, 0.55 finished share | `src/farmbench/engine/manure-storage.ts:102-104` | source-verified |
| Builder | `buildCompostPile(state, facilityId, feedstockKg, clock)` | `manure-storage.ts:856-924` | source-verified |
| Feedstock gate | `feedstockKg > herdManureKg(state)` -> `INSUFFICIENT_INVENTORY` | `manure-storage.ts:873-875` | source-verified |
| Draw | manure pool + storage draw | `manure-storage.ts:890-899` | source-verified |
| Finished mass | `floor(feedstock * COMPOST_FINISHED_SHARE)` | `manure-storage.ts:912-913` | source-verified |
| Flower feedstock | none | - | not found |

## What works

- Compost conserves mass (finished + lost = feedstock) and draws from a real stored pool.

## What is broken

- Flower cull cannot enter: the gate compares against herd manure and draws only from manure
  storage (F60-02).

## Fix

Add a flower-cull feedstock pool to the compost input, with its own mass accounting, or document
that cull flowers are disposed rather than composted.
