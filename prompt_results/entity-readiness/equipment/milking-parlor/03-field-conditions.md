# Stage 3 — Best and worst conditions (parlour floor, weather, visible risk)

**Stage verdict: Partially functional** (frozen/forced wear multipliers and visibility are live; mud and icy-approach conditions are not).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| `weatherWearMultiplier` publishes mud ×2.5, frozen ×1.6, forced ×1.5 | `src/farmbench/engine/machinery.ts#weatherWearMultiplier` lines 179–202, constants at 159–175 | source-verified | Pass (helper) |
| The collect path routes `freezing` and `force` into wear | `tools/livestock/registry-livestock.ts#collectLivestock` lines 1466–1470, 1835–1842 | source-verified | Pass |
| The collect path routes a parlour-floor water/mud fraction into `weatherWearMultiplier` so mud ×2.5 can bite | No `waterFraction` is passed; `MachineWeatherContext` at line 1466–1470 contains only `temperatureC`, `freezing`, `trafficOverride`; no parlour-floor hygiene seam exists | source-verified | **MP-MUD-WEAR (Medium)** |
| Agent sees weather, herd health and parlor state before committing; a forced milking is a chosen consequence | `get_machinery_status` publishes `freezing`, `freezingBasis`, `coldStartRiskPct`, `grounded`, `condition`, `mudWorkHours`, `weatherWearDeltaPct`; `get_dairy_status` publishes SCC, mastitis, withdrawal, tank temp; `force` is an explicit caller flag | source-verified | Pass |
| Frozen water lines / icy approaches refuse a winter milking | No gate in `collectLivestock`; freezing only raises wear (`COLD_WEAR_MULTIPLIER`) and `force` adds ×1.5 | source-verified | **MP-WINTER-MILK (Medium)** |

## Complete trace

- **Tool/action/schema.** `manage_livestock action:'collect'` admits `force` (boolean). There is no `parlorFloorCondition`, `floorWaterFraction` or `icyApproach` argument; caller-supplied condition labels would be advisory anyway under the state-derived rule.
- **Registration/availability.** Same as stage 2; collect is available in `M/A/E`; `get_machinery_status` (domain `machinery`, `phase:*`) and `get_dairy_status` are the pre-commit reads.
- **Handler/mutation.** `collectLivestock` reads `dailyWeather(...).tMinC`, builds `milkingWeather = { temperatureC: tMinC, freezing: tMinC < 0, trafficOverride: input.force === true }`, then calls `applyMachineWear(parlor, { hours: milkingHours, wearFactor: freezing ? COLD_WEAR_MULTIPLIER : 0.5, weather: milkingWeather })`. `weatherWearMultiplier` sees `waterFraction === undefined` → muddy=false; base is frozen ×1.6 or 1, multiplied by ×1.5 only when `trafficOverride` is true. Wear is `min(5, hours × wearFactor × 0.1 × multiplier)`.
- **Scheduler/Night.** The Night field-work pass (`machinery-system.ts#createMachinerySystem`, lines 360–440) *does* pass `waterFraction` through `workWeatherContext`; that path applies to work orders, not to parlor collect. Cold exposure at Night uses `coldStartFailureRisk`/`sprayerWaterFreezeRisk` (stage 8).
- **Persisted state/invariants.** `MachineState.mudWorkHours` and `weatherWearDeltaPct` are written only when `weatherWearMultiplier > 1` (`applyMachineWear`, lines 286–293); `condition` and `resaleValueCents` through `withRecomputedResale`.
- **Observation/alert.** `get_machinery_status` exposes `mudWorkHours`, `weatherWearDeltaPct`, `freezing`, `coldStartRiskPct`, `setupHint`; `get_dairy_status`/`Observation.parlourCrew` expose herd health. No notice is raised for a forced or muddy milking itself.
- **Ledger/NAV / repeat.** Wear does not post cash; it changes condition and recomputes resale (NAV). Repeated forced milkings accumulate the same bounded wear, so the consequence is repeatable; no runtime probe.

## Resolved since prior audit

- The "no visibility" concern is resolved: weather/parlor/herd state are published by the two status tools and by `Observation.parlourCrew`, and `force` is explicit. The remaining gaps are the missing mud seam and the missing winter-approach refusal (findings above).

Back to [pack index](README.md).
