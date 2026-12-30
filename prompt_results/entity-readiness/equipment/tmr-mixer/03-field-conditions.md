# 03 — Best and worst yard conditions

## Scope

Verify the mixer works on level, firm, dry ground and fails or is penalized on a muddy/frozen pad, frozen silage blocks, soaked hay and contaminated feed; that `weatherWearMultiplier` applies mud ×2.5, frozen ×1.6, forced ×1.5; and that the agent sees the pad/feed condition before committing, so forcing a job is a recorded choice.

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Persisted / observable | Evidence |
|---|---|---|---|---|
| Pad frozen | `mix_tmr` arg `padTemperatureC` / `pad_temperature_c` | `padFrozen = temperatureC !== undefined && temperatureC < 2`; without `trafficOverride` → `PAD_UNTRAFFICABLE` | Nothing persisted on rejection; with override the value and flag are stored in lot `tmrMix.pad` | source-verified |
| Pad muddy | `mix_tmr` arg `padWaterFraction` / `pad_water_fraction` | `padMuddy = waterFraction >= 0.85`; without `trafficOverride` → `PAD_UNTRAFFICABLE` | Same | source-verified |
| Forced work | `mix_tmr` arg `trafficOverride` / `traffic_override` | `weather.trafficOverride = true` → `weatherWearMultiplier` ×1.5, `terrainFuelUplift` +0.1 | `tmrMix.pad.trafficOverride`, `weatherWearDeltaPct`, `mudWorkHours` | source-verified |
| Frozen silage | `mix_tmr` arg `silageFrozen` / `silage_frozen` | Without override → `FEED_FROZEN`; with override the mix proceeds and `tmrMix.frozenSilage = true` | `tmrMix.frozenSilage`; `Observation.tmrMixing.frozenFeedCount` counts it | source-verified |
| Soaked hay | `mix_tmr` arg `haySoaked` / `hay_soaked` | Without override → `FEED_SOAKED`; with override the mix proceeds and `tmrMix.soakedHay = true` | `tmrMix.soakedHay`; `frozenFeedCount` counts it | source-verified |
| Wear multipliers | `weatherWearMultiplier` (`machinery.ts:166`) | Mud 2.5, frozen 1.6, forced ×1.5; cold-season `wearFactor` 4 vs 0.5; applied by `applyMachineWear` in `mix_tmr` | `mudWorkHours`, `weatherWearDeltaPct` on the machine | source-verified |
| Fuel terrain uplift | `terrainFuelUplift` (`machinery.ts:192`) | Mud +0.15, frozen +0.05, forced +0.10, fed to `machineFuelBurnL` | `tmrMix.fuelBurnL` | source-verified |
| Conditional state visibility | `Observation.tmrMixing` (`src/farmbench/engine/observe.ts:5530`) | Reads only the **caller-entered** `tmrMix.pad` on already-mixed lots | `waterFraction`, `temperatureC`, `trafficOverride`, `frozenSilage`, `soakedHay` | source-verified |

## Trace

The handler builds `weather: MachineWeatherContext` purely from request arguments. With no pad argument, `waterFraction`/`temperatureC` are `undefined`, so `weatherWearMultiplier(undefined)` is 1 and `padFrozen`/`padMuddy` are false. The only calendar fallback is `isFreezingSeason(clock.day)` for the wear factor, which does not trigger `PAD_UNTRAFFICABLE`.

There is no persisted pad or yard-condition state read by the handler (no weather read, no soil/trafficability seam). The TMR-mix observation exposes the values the caller supplied on previous lots, not an independent condition authority.

## Gate verdicts

- **Exposed:** pass — args exist in the closed schema.
- **Reachable:** pass — the agent can supply conditions and can force them.
- **Executed:** pass — the multipliers flow into `applyMachineWear` and `machineFuelBurnL`.
- **Effective:** **partial** — an agent that omits the args avoids every gate and penalty; conditions are caller self-report, not state-derived.
- **Observable:** **partial** — `tmrMixing` only echoes caller input; there is no pre-commit pad/feed status read.
- **Settled:** pass for wear/fuel once reported; nothing settles on a refusal.
- **Repeatable:** pass.

## Findings

- TMR-F02 (High): pad and feed-condition gates are caller-declared; omitting them bypasses the worst-condition tests entirely.
- TMR-F05 (Medium, related): the cold/frozen multiplier only bites via `wearFactor`; work rate is unaffected.

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **partially functional**.
