# Best and worst conditions

## Scope

Verify the parlor's wear multiplier reacts to bad milking conditions (mud ×2.5,
frozen ×1.6, forced ×1.5), that the agent can see herd health, weather and
parlour state before committing, and that a forced milking is a chosen
consequence. This is the "best and worst conditions" stage for milking, not a
field-soil audit.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `weatherWearMultiplier` (`src/farmbench/engine/machinery.ts`) publishes mud ×2.5, frozen ×1.6 and forced ×1.5 (`MUD_WEAR_MULTIPLIER`, `FROZEN_WEAR_MULTIPLIER`, `FORCED_WORK_WEAR_MULTIPLIER`), and returns a rounded multiplier. Evidence: source-verified. |
| Reachable | Partial | `collect` builds `milkingWeather = { temperatureC: tMinC, freezing: tMinC < 0, trafficOverride: input['force'] === true }`. It never passes `waterFraction`, so mud ×2.5 is unreachable through the parlor path; only frozen ×1.6 and forced ×1.5 can apply. Evidence: source-verified. |
| Executed | Pass | `applyMachineWear` is called with `hours = milkingSessionHours(herd.head)`, `wearFactor = freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5`, `weather: milkingWeather`, and stamps `weatherWearDeltaPct` and `mudWorkHours` when the multiplier exceeds 1. Evidence: source-verified. |
| Effective | Pass | `weatherWearMultiplier` is a pure function used by `applyMachineWear`; a forced (`force: true`) collect produces a larger condition drop (forced multiplier 1.5), which is recomputed into `resaleValueCents` by `withRecomputedResale`. Evidence: source-verified. |
| Observable & recoverable | Partial | Observation publishes machine condition, `freezing`, `freezingBasis`, `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct`, and `parlourCrew`; the agent can see herd health/SCC and weather before collecting. There is no disclosure of an icy approach or frozen water line. Evidence: source-verified. |
| Settled & durable | Pass | Wear persists on `MachineState` (`condition`, `engineHours`, `resaleValueCents`). Evidence: source-verified. |
| Repeatable | Pass (source) | The multiplier is stateless and deterministic per collect context. Evidence: source-verified. |

## Trace

`manage_livestock action=collect` → `dailyWeather(seed, day).tMinC` →
`milkingWeather` → `applyMachineWear(parlorMachine, { hours, wearFactor,
weather })` → `weatherWearMultiplier` → `withRecomputedResale` → persisted
`condition`/`resaleValueCents` → next Night `productUnitsPerHead` through
`machineWorkRateFactor(parlorCondition)`.

## Verdict

**Partially functional** (source-verified): frozen and forced conditions are
live; mud is not reachable; there is no winter icy-approach/frozen-line gate.

## Findings

- **MP-F05 (Medium)**: mud ×2.5 is unreachable for the parlor because
  `waterFraction` is never supplied.
- **MP-F01 (High)**: no frozen-water-line or icy-approach enforcement before a
  winter milking runs.
- **MP-F12 (Low)**: collect weather uses `dailyWeather(seed, day)` without
  `yearIndex`/climate, while the Night pass uses `weatherForRunDay`; year-2
  cold-wear conditions can differ from the Night weather.

