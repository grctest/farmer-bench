# Stage 1: Orientation — The solar-wind-electricity farmer

**Stage verdict: works.** Energy capacity, the seeded weather readout and contract terms are observable before conversion; the native contract-term slice is thin until a site exists.

## Intent from the design docs
`lat.md/enterprise-economics.md#Diversified enterprises` and `lat.md/land-water.md#Farm utilities` say an energy site carries capital, annual contracted revenue and a decommission liability, and that a weather reading precedes settlement. `lat.md/weather.md#Daily weather` supplies the daily solar/wind signal.

## What the current source actually does
- **runtime-probed:** seed 1, fresh session. `get_enterprise_status` returns `energyEconomics.solar = {capitalCentsPerAcre:900000, annualRevenueCentsPerAcre:120000, paybackYears:7.5, navDeltaCentsPerAcre:-330000}`, `energyWeather = {day:1, solarMjToday:8.9, windMs:11.1, settlementDays:365, enablingTool:"settle_energy_contracts"}` and an empty `energySiteStatus`.
- **runtime-probed:** after conversion, `energySiteStatus[0]` publishes `contractedFloorShare:0.4`, `gridExportShare:0.5`, `settlementDueDay:365`, `capacityKw:12`, `performanceRatio:0.8`, `conditionFactor:1` and `enablingTool:"settle_energy_contracts"`.
- **source-verified:** the slice is produced by `get_enterprise_status` at `src/farmbench/tools/registry/diversification.ts:488` and ultimately by `buildObservation` (`src/farmbench/engine/observe.ts`), not by a notice-only helper.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- Seed: `1`
- Observed ledger delta: cash 0; NAV 35,181,000 -> 34,731,000 after conversion (read-only stage itself: 0)
- Source symbols inspected: `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`, `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`, `#energyPaybackYears`, `src/farmbench/engine/observe.ts#buildObservation`, `lat.md/enterprise-economics.md#Diversified enterprises`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
