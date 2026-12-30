# 05 — Frost and winterisation

Constraint exercised: `frostPlantingGate` override, `frostProtectionOutcome` cap,
`winterisationStatus`, `burstPipeOutcome` charge, Evening arm → Night execution.

## Docs (docs-verified)

- `lat.md/land-water.md#Irrigation hazards and frost` — `FROST_TENDER_CROPS` is the key set of
  `FROST_CROP_HARDINESS_C` (corn, corn_early, sorghum +2 °C; hardy grains/forages −5/−8 °C);
  `frostPlantingGate` requires an explicit override; `frostProtectionOutcome` lifts survival to at
  most 0.85 for 18,000 c; `WINTERISATION_DEADLINE_DAY = 280`, `WINTERISATION_COST_CENTS = 6,000`,
  `BURST_PIPE_REPAIR_COST_CENTS = 65,000`, `BURST_REPAIR_WINDOW_DAYS = 21`; `pipeBurstIrrigationGate`
  refuses irrigation with `PIPE_BURST_ACTIVE` until `repair_burst_pipe` clears it.
- `lat.md/land-water.md#Water operations` — `armFrostProtection` books an Evening arm;
  `advanceWaterOpsNight` resolves it against seeded `tMinC` using `frostGuardActiveOn`; pivot
  service costs 6,000 c for +8 uniformity; `waterOpsAlerts` surfaces results.
- `lat.md/weather.md#Per-field weather and soil settlement` — Night burst uses
  `winterisationStatus` and `burstPipeOutcome`, appending a `BurstRepairRecord` and once-per-field-year
  `BURST_PIPE` notice.

## Source (source-verified)

- `src/farmbench/engine/water-rights.ts#frostPlantingGate` — `FROST_TENDER_CROPS` membership;
  threshold from `frostHardinessForCrop`; `effectiveForecast = forecast + protectedBufferC`;
  severe (≤0) risk 0.65 else 0.3; override returns `gated:true, requiresOverride:false` and warning
  `frost_override:planted_into_forecast_frost_stand_at_risk`.
- `src/farmbench/engine/water-rights.ts#frostProtectionOutcome` — `survivalFactor = min(1, 0.5 + lift)`
  with lift 0.35 at ≤0 °C (→ 0.85) or 0.2 otherwise (→ 0.7); cost 18,000 c; 1.0 when not a
  protected crop.
- `src/farmbench/engine/water-rights.ts#winterisationStatus` / `burstPipeOutcome` /
  `burstActive` / `clearBurstFromField`.
- `src/farmbench/engine/water-operations.ts#armFrostProtection` — default `targetDay = clock.day`,
  max 4 arms/night, 24 retained records, 18,000 c, `ALREADY_CONTAINED` for duplicate.
- `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` — resolves arms whose
  `targetYearIndex*365+targetDay` equals the completed tick's ordinal; preserves a stronger active
  guard (`frostGuardActiveOn`).
- `src/farmbench/tools/registry/water-operations.ts#manage_water_ops` — action `frost` calls
  `frostProtectionEligibility` (tender crop + forecast ≤ hardiness + 3 °C) before arming; action
  `winterise` creates the work order via `createWinteriseIrrigationWorkOrder` (6,000 c) which
  completes immediately; action `pivot` warns that service does not winterise.
- `src/farmbench/tools/registry/field-work.ts#winterise_irrigation` (order 471) and
  `tools/registry/infrastructure.ts#get_winterisation_status` / `repair_burst_pipe`.
- `src/farmbench/engine/agronomy-field-weather.ts` (249–285) — Night burst condition:
  `overdue && !winterised && (frost || tMinC < 0)`.
- `src/farmbench/engine/tick.ts` — `runTick` advances `state.clock` but passes
  `completedClock = state.clock` (the phase just finished), so an Evening arm for day D resolves at
  that same day's Night. Verified by the runtime probe below.

## Runtime (runtime-probed, seed 1)

| Call | Outcome |
|---|---|
| `plant_field corn` day 1 | `FROST_RISK`, `forecastMinC −1.8`, `failedStandRisk 0.65`, `requiresOverride:true` |
| `plant_field` with `frostOverride:true` | order proceeds; `frostRiskFlag` not set at creation (failing test) |
| `manage_water_ops frost` (corn stand, day 1, morning) | `OK`; 18,000 c; `FROST-0-1-F-001` armed for day 1 |
| `end_phase` ×3 (→ night) | guard stamped: `frostGuardOrdinal 1`, `frostGuardSurvivalFactor 0.85` |
| `winterise_irrigation` | `OK`; work order `complete` immediately; 6,000 c; `winterised:true` |
| `manage_water_ops winterise` after that | `ALREADY_CONTAINED` (`ALREADY_WINTERISED`) |
| `get_winterisation_status` | `OK`; deadline 280, `daysUntil 279`, burst cost 65,000 c |
| `manage_water_ops status` | `OK`; frost arm capacity {max 4, used 0, remaining 4}, outlets |
| `inspect_pivot` | `OK`; `clogged:false`, uniformity acceptable |

Unit tests passing: burst pipe truth table, live burst gate at tool boundary and completion,
`repair_burst_pipe` clears the stamp and posts the outcome cost, winterisation reachability and
the unwinterised-freeze alert.

Unit tests failing:
- `frostPlantingGate({cropId:'corn', forecastMinC:-3}).gated` — expects false, gets true. The
  hardiness table now pins corn at +2 °C (documented in `lat.md/land-water.md`), so the test
  expectation is stale.
- `createPlantingWorkOrder` with `frost_override` does not set `field.frostRiskFlag` before
  settlement (undefined). `frostRiskFlag` is set in `registry-work-order-planting.ts` inside the
  seed-settlement branch (lines ~559, ~1750); the order-creation path returns without it.

## Observations

- Evening arm → same-night resolution works as documented (`completedClock` = completed phase).
- The frost cap (0.85) and the asymmetric winterisation cost (6,000 c) vs burst (65,000 c + 21
  days out of service) are real and reachable.
- `manage_water_ops frost` checks `frostProtectionEligibility` in the registry before arming, which
  is the gate that returns `CROP_NOT_FROST_TENDER` / `NO_FORECAST_FROST` rather than arming a guard
  on a non-tender crop.
