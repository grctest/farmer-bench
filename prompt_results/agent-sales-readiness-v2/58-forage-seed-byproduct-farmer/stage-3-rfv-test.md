# Stage 3: RFV test

Status: **Tested RFV changes the quote through persisted lot state.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (and a second fixed seed for this lens). NOT RUN; see Evidence standard.

## What the source shows
- `testForageLot` (`src/farmbench/engine/forage.ts:1040-1083`) charges a fee and schedules a seeded result; night resolution (`:560-590`) publishes `testedRfv` on the inventory lot and revalues it.
- `sell_forage` reads `(lot as testedRfv).testedRfv ?? 100` and clamps the RFV factor to 0.6-1.2 (`src/farmbench/tools/registry/markets.ts:587,597-604`). Verdict: **works**.
