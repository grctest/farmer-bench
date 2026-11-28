# Stage 1: Orientation — The net-metering farmer

**Stage verdict: works.** Power availability, outage flag and an export quote are observable before any decision; the export quote uses an 8c/kWh engine tariff.

## Intent from the design docs
`lat.md/land-water.md#Farm utilities` describes on-farm power, outages and grid ties; `lat.md/enterprise-economics.md#Diversified enterprises` and `#Final energy settlement guards` describe any sale/credit path for produced power; `lat.md/marketing-channels.md#Direct channels` frames the public quote.

## What the current source actually does
- **runtime-probed:** seed 1 `get_power_status` returns `{power:null, available:true, generatorKw:0, generatorFuelL:0, autoTransfer:false, lowReserveNights:2, standaloneSurplus:null}` — the outage/generator state is a real read.
- **runtime-probed:** `buildObservation` publishes `sales.energyExport = {exportMeterKwh:0, tariffCentsPerKwh:8, creditCents:0, digesterAnnualRevenueCents:200000, enablingTool:"settle_power_export"}`; `sell_power_export` with no meter reports `exportKwh:0, tariffCentsPerKwh:8, creditCents:0, enablingTool:"settle_energy_contracts"`.
- **source-verified:** `src/farmbench/engine/observe.ts#buildObservation` and `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` assemble the slice; `src/farmbench/tools/registry/operations.ts#get_power_status` publishes the power read.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54.ts`
- Seed: `1`
- Observed ledger delta: cash 0; tariff 8c/kWh published through observation and the sale quote
- Source symbols inspected: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, `src/farmbench/tools/registry/operations.ts#get_power_status`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
