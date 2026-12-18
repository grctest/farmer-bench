# Stage 2 - Seasonal risk

`predationRisk`, `PREDATOR_PROFILES` and the seeded seasonal bands.

## What works (source-verified)

- `PREDATOR_PROFILES` publishes four predators with label, peak day, spread days,
  kill and injury probabilities and a protected flag: coyote peak 170/spread 90,
  fox 90/100, raptor 200/120, feral dog 180/150
  (`src/farmbench/engine/predation.ts` at ~44-77).
- `predationRisk(seed, herd, clock, state?)` draws once per predator on the
  dedicated `predation` RNG stream, builds a triangular seasonal band
  `0.2 + 0.8 * max(0, 1 - |day - peakDay| / spreadDays)`, takes the worst
  predator, then folds controls, guardian dogs, disposal method, carcass
  attractance and bedding hygiene into one probability capped at 0.2
  (`src/farmbench/engine/predation.ts` at ~373-439). The `predation` stream is
  registered in `src/farmbench/core/rng.ts#RNG_STREAMS`.
- `predationRiskBand` is one label authority (medium at 1%, high at 2%)
  (`src/farmbench/engine/predation.ts` at ~442-458), and `predationRiskView`
  delegates to `predationRisk` and `predationRiskBand` rather than re-deriving
  them (`src/farmbench/engine/predation.ts` at ~661-693).
- `predationProtectionEffect` measures the same engine risk with and without
  the herd's controls and guardian dogs, so the card publishes an effect rather
  than a formula (`src/farmbench/engine/predation.ts` at ~477-528).
- The Night pass really does draw against this risk and records events
  (`src/farmbench/engine/predation.ts#advancePredationNight` at ~880-1008),
  invoked from the Night domain passes (`src/farmbench/engine/labor-system.ts`
  at ~539).

## What is broken or missing for an AI agent

- **The draw is phase-keyed, so the view and settlement disagree.**
  `rngPhaseCoordinate(yearIndex, clock.phase, 'predation', herd:predator)` plus
  `uniform(seed, 'predation', day, phase, 0)` means the same day yields a
  different pressure in morning, afternoon, evening and night
  (`src/farmbench/engine/predation.ts` at ~385-399). The view runs in the
  current interactive phase; settlement runs on the Night pass. The band can
  flip between what the agent sees at the decision point and what settles.
  (Medium, `PF-5`.)
- **The Night draw runs on the wrong clock.** `advancePredationNight` takes no
  clock and reads `state.clock`, which by the time Night domain passes run is
  the post-advance morning of the next day
  (`src/farmbench/engine/tick.ts` at ~94-101;
  `src/farmbench/engine/labor-system.ts` at ~539). Event dates, notice dates and
  hygiene drift are therefore stamped a day ahead of the Night that produced
  them, unlike sibling passes that receive `completedClock` explicitly.
  (Medium, `PF-5`.)
- **The event cap turns risk off.** After 24 lifetime events the herd is
  skipped before the draw, so the band keeps reporting risk that can no longer
  realize (High, `PF-2`, stage 5).
- **The `predator_pressure` event does not touch this risk.** The catalog event
  exists (10%/year, 14 days, livestock) but nothing reads it
  (`src/farmbench/catalog/data/events/events.json`;
  only magnitude metadata in `src/farmbench/engine/events-breadth.ts` at ~39).
  (Medium, `PF-8`.)
- **Risk is per herd, not per head.** The probability has no head or animal-unit
  term and each event removes at most one head, so splitting a flock into
  several registered herds multiplies expected kills. (Low, `PF-18`.)
- **Protected status is decorative.** `raptor.protected` is published but never
  read anywhere (`src/farmbench/engine/predation.ts` at ~67). (Low, `PF-16`.)
- **Band percentage is tool-only.** The observation publishes the band label,
  not `nightlyRiskPct` (`src/farmbench/engine/observe.ts` at ~1442-1446;
  `src/farmbench/engine/predation.ts` at ~671-676). (Low, `PF-13`.)

## Fix

Key the risk draw to one fixed phase coordinate per day (for example always
`night`) so the day view and the Night settlement read the same number, pass the
completed Night clock into the predation pass, wrap `daysToPeak` to the next
annual peak, publish the nightly percentage in herd detail, and either wire the
`predator_pressure` event into the risk product or delete it.

## Verdict

**Seasonal and live, but the agent-facing band is not the settlement band.**
