# Stage 5: Capital and NAV — automation and sensor capital

## Intended behavior

`[[lat.md/scoring#NAV and outcomes]]` says NAV is the single source of truth and `scoreFarmRun` always carries both holding and forced-liquidation bases. `[[lat.md/scheduler#Capital automation]]` describes purchased automation assets as the priced equipment that executes standing Night rules, with capital, maintenance, power and residual-labour bands and a service obligation. `[[lat.md/agent-readiness#Post-v2 remediation pass]]` records NAV buckets for automation/sensor/water-right capital as closed. Resilience purchases should therefore enter NAV as assets (with haircuts on forced liquidation), not score as pure loss.

## What works now

- `AUTOMATION_ASSET_PROFILES` (`src/farmbench/engine/automation-assets.ts:53-157`) publishes capital, annual maintenance, kW, saved/still-required labour hours, scale basis and rule kind for nine kinds. `buyAutomationAsset` (`:207-274`) enforces scale, record cap and cash gates and posts a balanced `equipment`/`cash` ledger entry; probe `buy_automation assetKind=generator_auto_transfer` returned `OK costCents:2800000`.
- Scoring has explicit buckets: `NavBreakdown.automationAssets` and `.sensors` (`src/farmbench/engine/scoring.ts:45-50`), computed by `automationCapitalCents` (`:127-137`, capital × conditionPct/100) and `sensorCapitalCents` (`:140-146`), assembled at `:247-264`, summed in `navAssetTotalCents` (`:465-481`), and haircut at 0.6/0.5 for automation/sensors in forced liquidation (`:337-338`). The post-v2 fix is verified (RP-13).
- Probe: `computeDetailedNav` before purchases had `automationAssets:0, sensors:0`; after buying the generator and a `rain_gauge` sensor it reported `automationAssets:2800000, sensors:45000`. Cash moved from 10,000,000 to 7,182,000. So the $28k generator is not immediately a pure loss.
- `serviceAutomationAsset` (`src/farmbench/engine/automation-assets.ts:333-374`) restores condition to 100 for the annual maintenance fee and posts its own balanced entry; probe `service_automation assetId=AUTO-ASSET-1` returned `costCents:160000`.
- Sensors have residual value and improve irrigation advice via `sensorNoiseMultiplier` (`src/farmbench/engine/info-sensors.ts:160-176`); `buy_sensor` probe installed a field sensor at $180 with a $450 NAV bucket.

## What is broken or missing now

- **RP-17 (Medium) — wear is silent and consumes the entire bucket.** `useAutomationAsset` decrements `conditionPct` by one every night an asset executes or runs continuously (`src/farmbench/engine/automation-assets.ts:281-304`, called from `src/farmbench/engine/automation.ts:179-191,215-225`). In the 365-day probe both the generator and irrigation controller ended at `conditionPct:0` without any service call, and `automationCapitalCents` therefore values them at zero. Neither `buildObservation` nor `get_observation` emits a due-service alert; `AUTOMATION_ASSET_PROFILES.annualMaintenanceCents` is published but no calendar notice is derived from it.
- **RP-09 (Medium)** — the worn generator still reports power available because `powerAvailable` ignores asset condition, so the operator gets no functional signal that service is overdue.
- **RP-04 (High)** — the NAV credit does not translate into profit: the resilience probe ended $40,000 below the no-op baseline, exactly the two purchase prices, with no yield or revenue credit for backup power (see stage 7).
- The `rain_gauge` catalog sensor installed as kind `soil_moisture` in the probe; the catalog label and installed kind disagree, which can mislead an agent choosing a sensor for moisture-triggered irrigation. This is a data-label issue in `src/farmbench/catalog/sensors.ts` / `SENSOR_CATALOG`, advisory only.

## Exact fixes

1. Derive a due-service notice from `installedYearIndex`/`annualMaintenanceCents` and emit it through `src/farmbench/engine/observe.ts#buildObservation` with `enablingTool:'service_automation'` when `conditionPct <= 25`.
2. Make `powerAvailable` require the generator asset's `conditionPct > 0` (see stage-2 fix 4) so the NAV/power signal agrees with wear.
3. Add a scored benefit for continuity (e.g. protected yield or avoided loss) when a powered asset prevents an outage stop; otherwise document that automation capital is a cost centre in the score, not an edge.
4. Align `SENSOR_CATALOG` labels with installed `kind` values in `src/farmbench/engine/info-sensors.ts` so sensor choice matches the advertised effect.
