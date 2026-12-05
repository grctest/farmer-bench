# Stage 2 - Power

## Scope

`buy_automation assetKind=generator_auto_transfer`, `report_grid_outage` and
`refuel_generator`: scale/cash gates, bounded outage days, automatic-transfer
prerequisites, load coverage, nightly fuel burn, ledger cost and low-reserve
recovery.

## Trace

- **Purchase.** `buy_automation` (`tools/registry/operations.ts:870-916`) calls
  `buyAutomationAsset` (`engine/automation-assets.ts:142-235`). For
  `generator_auto_transfer` the profile is `generationKw: 20`, `fuelReserveL: 200`,
  capital 2,800,000c, `minScale: 0` (`engine/automation-profiles.ts:148-160`). A
  duplicate kind is refused `ALREADY_INSTALLED` (surfaced as
  `PRECONDITION_FAILED`), cash and the 20-asset cap are checked, the equipment/cash
  ledger posting is made, and `installGenerator` adds 20 kW and 200 L and sets
  `autoTransfer: true` (`power-system.ts:456-500`).
- **Outage reporting.** `report_grid_outage` (`operations.ts:1016-1056`) calls
  `reportGridOutage` (`power-system.ts:227-306`): 1..30 days
  (`MAX_OUTAGE_DAYS`), `ALREADY_OUT` unless `extend`, cause normalised to a known id
  or `unclassified`, and `applyPowerAvailabilityBucket` recomputes the opt-in NAV
  factor.
- **Usability and load.** `generatorUsable` (`power-system.ts:132-152`) requires the
  power seam, `autoTransfer`, kW > 0, fuel > 0, a non-failed infrastructure
  generator, and (when automation assets exist) a `generator_auto_transfer` asset
  with condition > 0. `installedAutomationLoadKw` sums serviced asset draw
  (`:155-162`). `powerAvailable` requires generator capacity times the
  infrastructure factor to cover the installed load during an outage (`:215-224`).
- **Night fuel burn.** `advancePowerNight` (`power-system.ts:342-415`) is called at
  the end of `runNightAutomations` (`engine/automation.ts:807`). It decrements the
  outage, burns `generatorNightFuelLitres` when carrying, posts `utilities` debit /
  `cash` credit, clamps fuel at zero, and publishes `OUTAGE_FUEL_EXHAUSTED`.
- **Recovery.** `refuel_generator` (`tools/registry/infrastructure.ts:663-749`)
  prices litres with `fuelDeliveryCostCents`, posts `fuel_expense`/`cash`, and
  increases `generatorFuelL`. The low-reserve alert
  (`power-system.ts:776-799`) names `refuel_generator`.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `buy_automation assetKind=generator_auto_transfer` | operations entry, `M/A/E`, generated schema | `buyAutomationAsset` | installs asset, power kW/fuel, posts capital | none | `automationAssets.assets[]`, `power` | `get_automation_status`, `get_power_status` | equipment/cash; NAV residual | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset`; `src/farmbench/engine/power-system.ts#installGenerator` | source-verified | Exposed pass; Reachable pass; Executed pass |
| `report_grid_outage` | operations entry, `*` | `reportGridOutage` | sets grid down for bounded days | consumption in Night | `power.gridUp/outageDaysRemaining/cause` | `get_power_status` | NAV availability bucket | `src/farmbench/engine/power-system.ts#reportGridOutage` | source-verified | Exposed pass; Executed pass |
| `refuel_generator` | machinery entry, `M/A/E`, closed schema `litres` | infrastructure handler | adds fuel, posts cost | none | `power.generatorFuelL` | low-reserve alert | fuel_expense/cash | `src/farmbench/tools/registry/infrastructure.ts` (`:666`) | source-verified | Exposed pass; Executed pass |

## Gate assessment

- **Exposed/Reachable:** pass - generator purchase has no scale gate and only the
  cash gate; outage and refuel tools are registered.
- **Executed:** pass - the Night path burns fuel and posts the ledger cost; the
  outage advances after rule evaluation so every reported night is seen as down
  (`automation.ts:805-807`).
- **Effective:** partial - backup power works while the asset exists, but selling
  the generator asset does not clear `power.generatorKw/fuel/autoTransfer` (PA39-H1,
  stage 5).
- **Observable and recoverable:** pass - low reserve, fuel exhausted and
  power-unavailable notices name the enabling tools.
- **Settled and durable:** pass for nightly burn (once per carried night, integer
  ledger posting); `refuel_generator` does not refresh `availabilityFactor`, so the
  NAV bucket can stay stale until the next Night (PA39-L2).
- **Repeatable and economical:** not established.
