# Consequence audit - infrastructure and automation

Source-first audit of deferred maintenance and failure across durable
infrastructure assets, sensing/automation controls and on-farm energy:
ditch, culvert, lane, field entrance, fence, gate, well, pump and generator,
through blocked drainage, escape/predation, trafficability loss, cascading
utility failure, sensor drift, energy shortfall, compliance, refusal, valuation
and year persistence.

## Scope

- Infrastructure kinds, `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS`
  (source-verified): ditch, culvert, lane, field_entrance, fence, gate, barn,
  silo, grain_bin, well, pump, generator, flower_cooler. Opening inventory
  (`src/farmbench/engine/scenario.ts#OPENING_INFRASTRUCTURE`): `grain_bin`,
  `silo`. The `water_system` and `perimeter_fence` structures are separate
  `StructureState` rows, not `InfrastructureAssetState`.
- Automation assets, `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS`
  (source-verified): auto_feeder, robotic_milker, auto_scraper,
  ventilation_controller, irrigation_controller, grain_dryer_controller,
  egg_collector, generator_auto_transfer, security_camera.
- Sensors, `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`
  (source-verified): rain_gauge, soil_moisture_probe, yield_monitor,
  farm_weather_station, market_terminal.
- Energy sites: `solar` and `wind` field conversions
  (`src/farmbench/engine/diversified-enterprises.ts#ENERGY_TECHNOLOGIES`);
  the digester is a separate `DigesterState` model, not an energy site.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (`2`, `3` specified for repeats; not executed) |
| Ruleset | `standard` declared; resolves `realism_v1` (single ruleset, `architecture.md`) |
| Opening scenario | canonical `standard` (`CANONICAL_OPENING_ID`) |
| Observability / detail | `full`; livestock detail `herd` requested (`individual` is the resolved default) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for year-boundary claims |
| Ruleset note | `realism_v1` zones/grid are the only mode; `realism_v1` used where zone/grid sensing matters |

## Evidence classes

- **source-verified** - every verdict and finding below was derived by reading
  the current source under `src/farmbench/**` (exact symbols cited).
- **committed-artifact** - none newly read for this run; prior committed
  baselines are not re-asserted.
- **runtime-probed** - none. Runtime was not re-probed; no probe was
  authorized. No tests, lint, typecheck, `lat check`, full checks or providers
  were run.
- **historical** - the prior reports in this folder, treated only as leads.

## Overall verdict

**Partially functional.**

- **Technical result: Partially functional.** The maintenance/failure lifecycle
  is real and shared across callers: per-kind due days, absolute-day overdue
  arithmetic, seeded Night failures, persisted `failed` stamps, field-work
  pausing, drainage derates, pump/well order gates, generator condition gates,
  automation wear/service/annual maintenance, sensor drift and paid
  recalibration, power outage fuel burn, and once-keyed energy/decommission
  settlement all have live callers (source-verified). Gaps remain where a
  failure class has no live consequence: fence/gate failure does not reach
  predation or an automatic escape incident, sensor outage state has no
  producer, the dryer has no service path, and conventional milking/cooling is
  not power-gated.
- **Economic result: Partially functional (capital valuation is compromised).**
  Most settlements are bounded and once-keyed, but the structure build/sale
  path mints value: every buildable structure is priced with
  `fullResaleValueCents > costCents` and can be sold immediately, and selling a
  built bin or cooler leaves its linked infrastructure asset priced in NAV
  (F-14-04 Critical, F-14-05 High). Backup-power capacity is also purchasable
  through two prices that differ ~28x (F-14-06).

## Highest-severity findings

1. **Critical** - `build_structure` mints NAV and cash: resale basis exceeds
   paid cost for barn, machine shed, hopper bin and flower cooler, and
   `sell_structure` pays the resale basis immediately (F-14-04).
2. **High** - `sell_structure` removes the structure but not its linked
   `InfrastructureAssetState`, leaving orphan NAV/spoilage state and making a
   legitimate rebuild fail on a duplicate asset id (F-14-05).
3. **Medium** - registering a `generator` infrastructure asset (100,000c)
   installs the same 20 kW auto-transfer backup the 2,800,000c
   `generator_auto_transfer` automation asset does (F-14-06).
4. **Medium** - failed fence/gate reaches theft exposure and pasture
   assignment, but not `predationRisk`, an automatic escape incident, or the
   `perimeter_fence` structure (F-14-07).

## Coverage caveats

- Runtime not re-probed. Numeric outcomes (flood loss, Breakage odds, drift
  magnitude) are bounds read from source, not measured draws.
- Prior reports are historical only. `findings-and-fixes.md` records each prior
  finding's current status against source.
- The single ruleset `realism_v1` is forced by `resolveRunConfig`; a
  `standard` label is recorded because the audit prompt asks for it, but the
  engine has no standard/realism toggle.
