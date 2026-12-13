# Stage 5 - Honey flow: bloom bonus to daily honey gain

Verdict: **PARTIAL**. The bloom multiplier is in the daily colony update, but
the wildflower calendar only participates for seamed colonies and the bloom
signal that reaches grade is derived once.

## The live path

`createApiarySystem` (`bees.ts` 1066-2010) runs each tick:

1. `inNectarSeason` from the catalog season (`bees.ts` 1093-1095).
2. Field bloom bonus and wildflower gap:
   `bloomMultiplier = bonus.nectarMultiplier * (apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR)`
   inside the seam branch (`bees.ts` 1260-1286); `WILDFLOWER_GAP_FACTOR` is
   0.55 (`bees.ts` 77).
3. `forageWeather = forageIndex({... blooming, smokeIndex, droughtSeverity})`
   (`bees.ts` 1295-1303), a 0..1 product of temperature, wind, rain, frost,
   bloom, smoke and drought factors (`apiary-quality.ts` 398-448).
4. `nectarFlow = inNectarSeason && queenright && !rented ? (daily_nectar_flow_kg
   * placementFactor * bloomMultiplier * (1 - sitingHazard)) / 4 *
   water.nectarFactor : 0` (`bees.ts` 1307-1318).
5. `updateColony` adds `nectarFlow * (population / 10000) * (health / 100) *
   forageWeather` to `honeyKg` (`bees.ts` 428-457).

So bloom does change daily honey gain: through `bloomMultiplier` and through
`blooming` in `forageIndex`.

## What is broken for an agent

1. For an unseamed colony `bloomMultiplier` stays 1 and `blooming` is the
   catalog season flag; `apiaryBloomActive` never affects honey gain
   (F33-04).
2. The calendar day basis is wrong (F33-01), so on true bloom days the gap
   factor can be 0.55 and outside bloom it can be 1.
3. Floral purity is latched: `honeyFloralPurityPct = entry.honeyFloralPurityPct
   ?? (blooming ? 92 : bloomActive ? 88 : 80)` (`bees-winter-storage.ts`
   121-122) is written back every tick (`bees.ts` 1538), so the bloom input
   only applies on the first tick of the colony and never again. See F33-07.
4. `droughtSeverity` and `smokeIndex` are computed from events/regime/work
   windows (`bees.ts` 1125-1140), so drought and smoke do reach the same
   forage index - a positive, though they are not bloom-specific.

## Fix

- Use one converted calendar for both `bloomMultiplier` and `blooming`, and
  apply the wildflower gap to all colonies (F33-01, F33-04).
- Re-derive (or decay toward) floral purity each tick instead of latching the
  first value (F33-07).
