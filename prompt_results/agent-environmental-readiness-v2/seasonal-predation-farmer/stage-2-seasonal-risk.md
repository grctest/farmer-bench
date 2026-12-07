# Stage 2 — Seasonal risk

Are `predationRisk`, `PREDATOR_PROFILES` and the seeded seasonal bands real and live?

## What works

- **Profiles are populated and seasonal.** `PREDATOR_PROFILES` in `src/farmbench/engine/predation.ts` defines several predators (fox peak day 90/spread 100, raptor peak 200/spread 120, feral dog peak 180/spread 150, and another at lines 40–44), each with `killP`, `injuryP` and a `protected` flag.
- **The season band is a real function of the day.** `predationRisk` computes `season = 0.2 + 0.8 * max(0, 1 - |day - peakDay| / spreadDays)` per predator, multiplies by `killP` and a seeded `(0.7 + draw*0.6)` jitter, takes the strongest predator, then applies control, guardian, carcass and bedding-hygiene modifiers and caps the nightly probability at 0.2 (`src/farmbench/engine/predation.ts#predationRisk`).
- **It is the single authority** read by both the Night draw (`advancePredationNight`) and the agent view (`predationRiskView`), so the demonstrated risk is the one applied.
- **Deterministic.** The per-predator draw is `uniform(seed, 'predation', clock.day, rngPhaseCoordinate(...), 0)`.

## What is broken or missing for an AI agent

- **Off-season risk never reaches zero** because of the 0.2 floor; "low season" is a weaker band, not an off switch. This is a calibration choice, not a break, but the agent should not assume zero.
- **`peakDay` is a bare day-of-year** with no wrap handling: `daysToPeak` is simply `peakDay - clock.day`, so after the peak it goes negative rather than counting to next year's peak. An agent reading `daysToPeak` in the off-season gets a misleading negative number. (Low.)
- **Protected predators still kill** at the same modelled rate; the `protected` flag is not consulted by `predationRisk`, so there is no legal asymmetry in risk for raptors even though controls might be restricted.

## Key references

- `lat.md/livestock.md`
- `src/farmbench/engine/predation.ts#predationRisk`, `#PREDATOR_PROFILES`, `#predationRiskView`
