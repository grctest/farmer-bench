# Stage 4 - Colony poisoning: is `spray_adjacent` exposure applied?

Verdict: **WORKS** - drift really damages colonies, with bounded magnitude.

## Evidence

`createApiarySystem` (`bees.ts` 1066-2010) each tick:

- finds an active spray order (or one completed this tick) -
  `sprayOrder` at 1096-1103;
- computes per-colony `driftExposure` from wind, field and placement
  (1210-1222);
- if exposure > 0, the spray is active, it has not already hit this colony
  today, it is **not coordinated**, and a seeded roll is below 0.1, applies
  5 health points of loss and accumulates `beekeeperHit` from
  `beekeeperFallout` (1226-1255);
- siting hazard from `assessHiveSiting` for `spray_adjacent` also reduces honey
  and value (`apiary-quality.ts` 780-791; `bees.ts` 1256-1259, 1528, 1543-1549).

So `spray_adjacent` is not a label: it changes colony health, siting hazard,
honey value and (via `forageWeather * (1 - sitingHazard)`) daily gain.

## What is broken for an agent

- The 10% daily roll means a bloom spray beside hives usually does **no** damage on a given day; the expected loss is small compared with the 0.25 hazard share. That is a calibration choice, not a wiring bug.
- The `beekeeperFallout` call here uses `bloomSpray: field-or-nectar-season`, which is broader than the contract path's flowering-only evidence (`bees.ts` 1246-1254 vs 1714-1727): an apiary-side fallout can fire for a spray in the nectar season on a non-flowering field.

## Fix

- Use the same persisted spray evidence (`contractBloomSpray`-style applied tick plus flowering stage) in the tick path so the two fallout paths agree.
