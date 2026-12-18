# Verification - infrastructure and automation

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`/`3` specified, not executed) |
| Ruleset | `standard` declared; resolves `realism_v1` (single ruleset) |
| Opening | canonical `standard` |
| Observability / detail | `full` / `herd` requested (`individual` resolved) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for year-boundary claims (not executed) |

## Source-derived checks (performed)

Each check was made by reading the named file and following the caller chain with
repository-wide symbol search (`rg`/`grep`) in `src/farmbench/**`.

1. `infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` has 13 kinds and
   `#MAX_INFRASTRUCTURE_ASSETS` is 100; `#InfrastructureAssetState` carries
   condition, due day, repair cost, inspection/failure/storm/flood/notice stamps.
2. `infrastructure-service.ts#infrastructureDueDay` publishes one due day per
   kind (ditch 90 ... generator 100, flower cooler 150);
   `#infrastructureOverdueDays` uses `(yearIndex - origin) * 365 + day - dueDay`
   with last-inspection, registration, then previous-year origin.
3. `infrastructure-service.ts#infrastructureServiceFactor` is condition-derived
   and zero at/below `STRUCTURE_FAILED_CONDITION_PCT` (20);
   `#INFRASTRUCTURE_SERVICE_DERATES`, `#DRAINAGE_ASSET_KINDS`,
   `#drainageAssetServiceFactor` and `#applyInfrastructureServiceDerates` persist
   field drainage/service factors.
4. `infrastructure-assets.ts#infrastructureBlocksField` is consumed by
   `scheduler/index.ts` at lines 972 (active pause), 1250 (queued skip), 1812 and
   1890 (resume paths); `#infrastructureFieldGate` supplies the code, ids, scope
   and `repair_infrastructure_asset`.
5. `automation.ts#runNightAutomations` is called only from
   `scheduler/index.ts#createSchedulerSystem` at Night (line 2309) and chains
   `advanceInfrastructureNight`, `advanceDrainageNight`,
   `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`,
   `chargeAutomationLabourNight`, rule execution and `advancePowerNight`.
6. `advanceInfrastructureNight` rolls seeded Night failures (risk
   `min(0.9, ...)`), stamps `failed`, emits once-per-year due/failure notices with
   enabling tools, writes runoff stamps for newly failed drainage assets, runs the
   pump-dependent exposure and the storage tail.
7. `inspectInfrastructureAsset` risk is `min(0.95, ...)`, applies a one-time
   −15 condition on first failure and never re-charges an already failed asset.
8. `repairInfrastructureAsset` restores condition 100, clears failure/notice
   stamps and posts `repairs`/`cash` by the recorded cost; a repeat is refused.
9. `applyStructureWeatherDamage`, `applyFloodAssetExposure` and
   `applyMachineStormDamage` are called from `events.ts`; the flood exposure runs
   only on a Night with an active flood event and an open flood incident.
10. `power-system.ts#generatorUsable` requires the power seam, auto transfer,
    positive kW and fuel, `generatorInfrastructureFactor` > 0 and a serviced
    `generator_auto_transfer` asset when one exists; `#installedAutomationLoadKw`
    sums serviced automation kW; `#powerAvailable` is true with no seam or a live
    grid; `#lowGeneratorReserveAlert` fires below two outage nights;
    `#MAX_OUTAGE_DAYS` is 30; `POWER_LOAD_SHEDDING_MODE` is `skip_all`.
11. `automation-assets.ts#chargeAutomationAnnualMaintenance` stamps
    `lastMaintenanceYearIndex` per asset on day 1; `#serviceAutomationAsset`
    prices `annualMaintenance * (100 - condition)/100`; `#sellAutomationAsset`
    pays `capital * condition/100` and clears generator capacity for the
    generator kind; `#useAutomationAsset` wears one point per executed Night.
12. `sensor-irrigation.ts#advanceSensorDriftNight` accrues drift on active
    recalibratable sensors from the persisted date, once per day;
    `#recalibrateSensor` charges 3,500c and retains 25% drift; the advice error
    reads drift through `#moistureNoiseMultiplier`.
13. `info-sensors.ts#SENSOR_CATALOG` has five devices; `#sensorNoiseMultiplier`
    clamps the product to 0.15; `#sensorResidualCents` backs the sensor NAV
    bucket in `scoring.ts`.
14. `diversified-enterprises.ts#ENERGY_TECHNOLOGIES` is `['solar','wind']`; the
    digester is a separate state model. Conversion books capital and a 10%
    decommission payable once; settlement is annual and once-keyed per
    site-year; retirement discharges the payable once and refuses when cash plus
    proceeds cannot cover it.
15. `predation.ts#advancePredationNight` runs in `labor-system.ts` and settles
    head loss/injury with a risk capped at 0.2; `#predationRisk` reads no fence or
    gate state.
16. `farm-security.ts#theftExposureFactor` is the only consumer of failed
    fence/gate condition (uplift 0.35/0.2, capped 2x), and
    `housing.ts#validatePastureAssignment` refuses pasture on any failed
    infrastructure kind.
17. `shop.ts#maintenanceDue` is still year-blind (`asset.dueDay < clock.day`).
18. `serviceDryer` has no caller; `SensorState.outageUntilYearIndex/Day` has no
    writer; `SuccessionTransferState` has no writer.
19. `structures.ts` prices barn 2,000,000/2,500,000, machine shed
    1,600,000/2,000,000, hopper 475,000/800,000 per 1,000 bu and flower cooler
    400,000/500,000 (cost/resale), and `sell_structure` removes structures only.

## Authorized probes

None. `src/farmbench/engine/authorized-probe.ts#assertProbeAuthorized` gates any
probe recording on explicit operator authorization; no probe was authorized, and
no dispatcher call or hash was recorded.

## Replay / year-boundary assertions (source-derived)

- Overdue arithmetic is absolute-day based and never resets at the year
  boundary; `lastDueNoticeYearIndex`/`lastFailureNoticeYearIndex` re-notify per
  year without clearing failure.
- `advancePowerNight` keeps `outageDaysRemaining` across the boundary;
  `advanceSensorDriftNight` keeps drift and its day stamps; energy settlement
  once keys include the year, so a second season settles rather than being
  suppressed.
- Annual maintenance and drainage maintenance are deliberately re-charged on
  day 1 of each year behind per-asset/per-field year stamps.
- No 730-day run was executed; these assertions follow from the arithmetic and
  from the absence of any year-index reset branch.

## Explicit non-re-probed statement

Runtime was **not** re-probed. No tests, lint, typecheck, `lat check`, full
checks, season runs or live model providers were run. No source, test, catalog,
configuration or `lat.md/` file was modified. Every verdict is source-verified
or, where marked, historical from the prior reports in this folder.

## Deliverables

README.md, gate-01 through gate-10, causal-chain-matrix.md,
findings-and-fixes.md, verification.md - written only under
`prompt_results/consequences/equipment/14-infrastructure-and-automation/`.
