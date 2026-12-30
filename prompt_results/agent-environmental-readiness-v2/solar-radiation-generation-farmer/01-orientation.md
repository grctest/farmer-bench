# Orientation

## What the agent can see before acting

`get_observation` is the broad read. On seed 1 it returned `weather.solarMj =
8.9`, `weather.solarAnchorGapMj = -6.4`, a bounded seven-day
`weather.forecastOutlook` (p10/p50/p90 per variable), and a `diversified`
block with `energyQuotes`, `energySites` and `energySiteFieldIds`. The quote
for the only 40-acre field was:

```json
{ "fieldId": "F-001", "technology": "solar", "acres": 40,
  "capitalCents": 36000000, "annualRevenueCents": 4800000,
  "paybackYears": 7.5, "capacityKw": 480, "affordable": false }
```

`get_enterprise_status` is the energy-specific read. It exposes
`energyWeather` (`solarMjToday`, `settlementDays`, `source:
"weatherForRunDay"`), `energyEconomics` (capital, annual revenue, payback,
NAV delta), `energySiteStatus` (capacity kW, performance ratio, condition
factor, `contractedFloorShare`, `gridExportShare`, settlement due day,
decommission liability) and the raw `diversified.energySites` records (including
`capitalCents`, `annualRevenueCents`, `installedDay`).

`get_field_status` is the field-level read. Its row has 74 keys and **no
`energyUse`**, no energy site id and no solar reading. After conversion it
still reported `cropStand: undefined` and no energy marker, so the agent cannot
confirm the conversion from its normal field tool.

## What works

- Both `get_observation` and `get_enterprise_status` publish the daily solar
  signal before any revenue is booked (`source-verified`,
  `runtime-probed`).
- `get_enterprise_status` publishes the contract terms an agent needs to reason
  about settlement: 50% on-farm / 50% export, 365-day due day, capacity,
  performance ratio, condition and decommission liability.
- `get_observation.diversified.energyQuotes` makes the lever discoverable at
  day 1 even on a farm with no existing energy site.
- `get_observation` exposes `weather.forecastOutlook` with `solarMj` p10/p50/p90
  and `weather.solarAnchorGapMj`, so an agent can see both the current
  radiation and the climate-anchor deviation.

## What is broken or misleading

1. **The orientation quote hides the reachable staged path.**
   `buildObservation` calls `energyConversionQuote(state, field.id, technology)`
   with no `acres` argument, so the quote prices the whole 40-acre field
   ($360,000) and reports `affordable: false` for a starting cash of $100,000.
   `convert_field_to_energy` accepts `acres: 1` (the minimum is
   `ENERGY_MIN_STAGE_ACRES = 1`, $9,000), and the insufficient-funds error does
   publish `minStageAcres: 1`, but the observation quote never mentions it. An
   agent that trusts the quote concludes solar is unaffordable and may never
   call the tool.
   - Source: `src/farmbench/engine/observe.ts` (`energyQuotes` loop),
     `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote`.
2. **`get_field_status` hides `energyUse`.** Only
   `get_observation.diversified.energySiteFieldIds` and
   `get_enterprise_status.diversified.energySites[].fieldId` disclose the
   conversion. A field-level check reads as if the field is merely fallow.
   - Source: `src/farmbench/tools/registry/observability.ts#getFieldStatus`;
     field state type in `src/farmbench/engine/state/field-state.ts` has
     `energyUse`, but the row builder never emits it.
3. **`get_profit_levers` is a 1-day availability proxy.** The `energy` lever
   returns `available` whenever `state.fields.length > 0`; it does not check
   for an unconverted field, cash, or the minimum stage, and it stayed
   `available` after the seed-1 conversion.
   - Source: `src/farmbench/engine/profit-opportunities.ts` (`opportunityAvailable`,
     `case 'energy': return state.fields.length > 0;`).
4. **`energyQuotes` re-quotes already-converted fields.** The same loop covers
   `state.fields.slice(0, 8)` without filtering `field.energyUse`, so after
   conversion the observation still suggests converting the same field.
   - Source: `src/farmbench/engine/observe.ts` (`energyQuotes`).

## Evidence

- `runtime-probed`: seed 1, day 1, farm cash 10,000,000c; `get_observation`,
  `get_enterprise_status`, `get_field_status` before and after 1-acre
  conversion; `get_profit_levers` before and after conversion.
- `source-verified`: `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/tools/registry/observability.ts#getFieldStatus`,
  `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`,
  `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable`,
  `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote`.
- `doc-derived`: `lat.md/weather.md`, `lat.md/enterprise-economics.md`
  ("Diversified enterprises", "Final energy settlement guards"),
  `lat.md/tool-domains.md` ("Schema fallbacks").
