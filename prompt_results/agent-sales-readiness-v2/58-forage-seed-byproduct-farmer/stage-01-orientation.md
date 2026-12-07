# Stage 1 - Orientation

Does `buildObservation` surface forage lots, storage, RFV test results and sale tools?

## Gate verdict

**Partially functional.** Storage bands and forage alerts are surfaced with enabling tools; a
per-lot RFV readout is not.

## Evidence matrix

| Trace item | Finding | Source symbol | Evidence |
|---|---|---|---|
| Storage bands | `FORAGE_STORAGE` entries published | `src/farmbench/engine/observe.ts:533` | source-verified |
| Forage alerts | `forageAlerts` feeds observation | `src/farmbench/engine/forage.ts` (via `crops.md:117`) | source-verified |
| Sale enabling tool | `manage_forage` action `sell_forage` | `src/farmbench/engine/forage.ts:1020` | source-verified |
| Sale tool | `sell_forage` registered once | `src/farmbench/tools/registry/markets.ts:631` | source-verified |
| RFV per lot | not published in the observation slice I traced | - | not found |

## What works

- An agent sees storage options and receives alerts that name `manage_forage`/`sell_forage`.

## What is broken

- The tested RFV lives on the inventory lot (`forage.ts:838-844`) but is not obviously echoed in
  observation; the agent must call `manage_forage status`.

## Fix

Add a `forage` observation slice listing each lot's `testedRfv`, quantity, storage id, spoilage and
the `sell_forage` enabling tool.
