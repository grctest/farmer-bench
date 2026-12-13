# Stage 3 - Nectar desiccation: does drought cut honey gain?

Verdict: **WORKS** - drought reaches apiary forage and honey gain, though not
through a single severity authority.

## The live path

1. The apiary tick derives `droughtSeverity`: drought event 0.8, drought
   regime 0.6, or a dry streak scaled up to 0.7 (`bees.ts` 1125-1135).
2. `forageIndex` multiplies by `droughtDesiccationFactor(severity)` =
   `max(0, 1 - 1.25 * severity)` (`apiary-quality.ts` 106-110, 435).
3. `forageWeather` from that index multiplies the honey added by
   `updateColony` (`bees.ts` 1295-1318, 428-457).
4. Drought also arms the dearth debit: `forageDearth` when
   `inNectarSeason && droughtSeverity >= DROUGHT_DEARTH_SEVERITY` (0.6)
   (`bees.ts` 1287-1294, 90); past the 28-tick grace the colony loses health
   and population (`bees.ts` 1331-1341).

So a drought event at 0.8 zeroes the desiccation factor (honey gain loses that
term) and floors a 0.6 regime at 0.25. It does not cut the nectar-flow term
itself to zero - the flow is still `daily_nectar_flow_kg` based - so the
"near zero" claim is only true for a high-severity event and depends on the
other forage factors.

## What is broken for an agent

The severity is a hardcoded ladder, not the event's own severity band:
`droughtSeverityForState` (`water-rights.ts` 310-319) reads
`eventSeverityMagnitude(active)` with compound amplification, and returns 0
for a drought regime with no event. The apiary uses 0.8 for every drought
event regardless of its band and 0.6 for a regime. Two systems therefore
disagree about the same drought: a light drought event desiccates the apiary
more than its band says, while a drought regime is invisible to the
water-rights severity. See F34-02.

## Fix

- Call `droughtSeverityForState` (and fall back to regime severity only when
  no event exists) in `createApiarySystem` instead of the local ladder.
