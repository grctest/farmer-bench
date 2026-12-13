# Stage 1 - Orientation: is power state and any export term visible before decisions?

## What the docs intend

`lat.md/land-water.md#Farm utilities` says `report_grid_outage` and `get_power_status` expose the power seam, and the asset watch is read-only. `lat.md/enterprise-economics.md` says `settlePowerExport` is the cash-out stage of the one kWh authority and `settleEnergyContracts` is the single kWh authority. An agent should be able to see grid state, outage days, fuel, and the export tariff/credit before choosing what to do.

## What the source does

- `src/farmbench/engine/observe.ts#buildObservation` -> `buildObservationTail` (`observe.ts:3341`) assembles the observation. `salesView` comes from `buildSalesObservationSlices` (`observe-views.ts:4680`) and is attached at `observe.ts:3656`.
- Power state is projected inside `observation.infrastructure.power` (`observe.ts:2656`): `gridUp`, `cause`, `outageDaysRemaining`, `generatorFuelL`. It is `null` only when no power seam exists.
- The export term is `observation.sales.energyExport` (`observe-views.ts:1346-1360`): `exportMeterKwh`, `tariffCentsPerKwh`, `creditCents`, `digesterAnnualRevenueCents`, and `enablingTool: 'settle_power_export'`. It is emitted only when `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0`.
- Outage alerts are added by `observe-alerts.ts` (`power:outage`, `generator_refuel`, `GENERATOR_LOW_RESERVE` at `observe-alerts.ts:3858-3862`).
- `get_power_status` (`tools/registry/operations.ts:880-950`) always returns `power`, `available`, generator fields, `exportQuote`, `gridExportShare`, `settlementDueDay`, `lastExportDay`, and the outage hazard note.

## Live-caller chain

`buildObservation` -> `buildObservationTail` -> `buildSalesObservationSlices` -> `powerExportQuoteCents`; `get_power_status.invoke` -> `powerExportQuoteCents` + `lowGeneratorReserveAlert` + `powerAvailable`.

## Assessment

Works. An agent can see outage state, fuel, and the tariff on demand. The only orientation gap: `sales.energyExport` is omitted while the meter is empty, so a fresh agent sees no export term in the default observation and must call `get_power_status` (or read the tool description) to learn the 8 c/kWh tariff. That is a discoverability wrinkle, not a broken path; `get_power_status` is the documented enabling tool and is always available.

Runtime status: not re-probed (source-only batch).
