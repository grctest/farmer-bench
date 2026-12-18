# Stage 5 — Advance

Question: drive `advanceAllZones`; does each planted zone advance once per tick, with none skipped
or double-stepped?

## What works (source-verified)

- `src/farmbench/engine/crop-zones.ts#advanceAllZones` (`:851-871`) is
  `zones.map(zone => advanceZoneTick(zone, {...input, soilTempC, vernalizationHoursDelta?}))` —
  exactly one `advanceZoneTick` invocation per zone per call. The Night chilling delta is applied
  only to vernalizing stands (`:865-869`).
- `advanceZoneTick` (`:686-843`) no-ops for a zone with no stand or a failed stand (`:723-724`:
  `if (stand === undefined || stand.stage === 'failed') return zone`), so the map neither skips a
  planted zone nor double-steps a dead one. Kill gates are shared with whole-field stands via
  `crop-kill-gates.ts#evaluateCropKillGates` (`:726-759`), stamping `stage:'failed'`,
  `standStatus:'failed'`.
- Live caller: `src/farmbench/engine/agronomy.ts#createAgronomySystem` at `:2124`, once per phase by
  the canonical system order (`lat.md/simulation.md#Tick ordering`), with `gddScale: frost ? 0 :
  0.25` (`:2119`) — four phases × 0.25 = one full GDD-day per day, exactly one step per tick.
  `#advanceAllZones` is the only live caller of this helper; no duplicate/dangling call sites.
  `field.zones` is filtered to croppable zones (`croppingAcresZoneIds`) and written back by id
  (`agronomy.ts:2166-2170`: `zones: field.zones.map(z => advancedZones.get(z.id) ?? z)`), so a zone
  is advanced once and preserved once.
- `lat.md/crops.md#Crop development` and `lat.md/spatial-realism.md#Field zones` promise exactly
  this per-phase zonal development; the code matches.

## What is broken / missing (Low, finding F4)

- All zones on a field share one weather/soil sample: `agronomy.ts:2100-2165` passes a single
  `soilTempC: field.soil.temperatureC`, `tMinC/tMaxC` from `fieldWeather(...)`, one `frostMinC`,
  `wfps`, `pondDepthMm`, `hailIntensity` and `domeLossPerDay` to `advanceAllZones`. Zone-level soil
  (`zoneSoils`) and cell truth (`gridRef`, `zoneStripsForField`) are not consulted, so a zone's own
  moisture/temperature cannot advance it differently. `lat.md/spatial-realism.md#Field zones`
  says "using local weather at the same per-phase GDD cadence as field stands" — the cadence holds,
  the locality does not. Live chain: `agronomy.ts:2124` → `advanceAllZones` → one
  `input` object reused for every zone (`crop-zones.ts:861-869`).
- Guard conditions in the caller skip zonal advancement entirely for fields with `energyUse`, a
  fully committed land enterprise (`enterpriseUse` with 0 croppable acres) or an active pond
  (`agronomy.ts:2090-2100`, `cropFullyCommittedForField` at `:1245-1251`); these are documented
  seams, not defects, but an agent should know a zoned field under a pond does not accumulate GDD.

## How to fix

- In `agronomy.ts#createAgronomySystem`, derive per-zone `soilTempC`/`tMinC`/`tMaxC` (and water/
  hail channels) from `zoneSoils` and grid cell rollups, then call `advanceZoneTick` per zone with
  its own inputs (keeping one call per zone per phase). Add a fixed-seed test that two zones with
  different soil temperature accrue different GDD in the same phase.
- Keep the `gddScale: 0.25` four-phase composition; do not scale per zone independently.

## Evidence

- Source-verified caller chain `agronomy.ts:2124` → `crop-zones.ts#advanceAllZones:851`. No runtime
  probe executed.

## Resolved since prior audit

- Prior F4 is confirmed present (`agronomy.ts` still passes field-level weather). No change.
