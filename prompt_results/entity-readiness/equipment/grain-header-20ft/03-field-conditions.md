# Stage 3 — Best and worst field conditions (trafficability, mud, frost, weather wear/fuel)

**Verdict: Fully functional.** Perfect vs ruined conditions produce different wear, fuel and availability; the standing-crop lodging/wetness that prices loss is weather-derived rather than a persisted stand state (GH-LOSS-INPUT, Medium, carried to stages 4 and 9).

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
|---|---|---|---|
| Weather/trafficability context reaches wear and fuel | source-verified | `engine/machinery.ts#weatherWearMultiplier` (179), `#terrainFuelUplift` (205), `MachineWeatherContext` (145) | pass |
| Mud/frozen/forced-work multipliers bounded | source-verified | `MUD_WEAR_MULTIPLIER 2.5`, `FROZEN_WEAR_MULTIPLIER 1.6`, `FORCED_WORK_WEAR_MULTIPLIER 1.5`, matching fuel uplifts (158–175) | pass |
| Rain/wind-derived lodging published before commitment | source-verified | `engine/observe-alerts.ts` `crop:lodging` alert (1635–1665) via `#lodgingPercentFromWeather` | pass (Resolved since prior audit: lodging-unobservable) |
| Wet/frost work window closes with actionable code | source-verified | `work-windows.ts#assessWorkWindow` / `#workWindowGate`; `fieldWorkToolEntries` `WORK_WINDOW_CLOSED` | pass |
| `buildObservation` publishes conditions and alerts | source-verified | `engine/observe.ts#buildObservation`; `observe-alerts.ts` | pass |
| Header loss varies with ruined conditions | source-verified | `harvest.ts#combineLossFromSettings` lodging term 396–403 (`min(6, lodged*0.08)`); `crop-completion-harvest.ts#applyHarvestCompletion` 1034–1065 | pass, but weather-derived (GH-LOSS-INPUT) |
| Cold-season wear multipler exported and applied | source-verified | `machinery.ts#COLD_WEAR_MULTIPLIER` (167), `machinery-system.ts` wearFactor 438–440 | pass |

## Complete trace

- **Exposed:** `get_field_status`, `get_observation`, `manage_work_windows` (enable/read), `harvest_field`/`start_work_order` with `trafficOverride`.
- **Reachable:** `WORK_WINDOW_CLOSED` (spray/harvest/outdoor) with reason codes `LIGHTNING_WINDOW`/`SMOKE_RESTRICTED`/`TRAFFICABILITY` and enabling `manage_work_windows` or `install_tile`. `trafficOverride` is a caller attestation that permits forced work but prices extra mud wear/fuel (machinery.ts 172–175, 200, 222).
- **Executed:** `createMachinerySystem` passes `MachineWeatherContext` into `applyMachineWear` (`machinery-system.ts#497/#518`); `weatherWearMultiplier`/`terrainFuelUplift` compute bounded multipliers; `headerBreakageHazard` gates header-only failure (machinery-system 423–426).
- **Effective:** condition/resale recomputed via `withRecomputedResale`; fuel tank draw via `fuelBurnAgainstReserve`; lodging adds up to 6 points rotor loss in settlement.
- **Observable:** condition, `mudWorkHours`, `weatherWearDeltaPct`, cold-start risk, crop:lodging alert; enabling tools disclosed.
- **Settled / durable:** wear/repair ledger once-keys; invariants after invoke; year-boundary cold caps (`MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`).
- **Economical:** deferred (stage 12); no runtime probe.

Findings touching this stage: GH-LOSS-INPUT (Medium), GH-LOSS-SPEED (Medium — speed threshold, stage 4).
