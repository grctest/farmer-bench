# Stage 1 - Orientation

- Status: **partial**. The observation shows today's solar/wind, but not energy
  capacity, contract terms, decommission liability or the settlement due day
  before conversion.
- Docs: `lat.md/enterprise-economics.md` (Diversified enterprises, Final energy
  settlement guards), `lat.md/land-water.md` (Farm utilities), `lat.md/weather.md`
  (Daily weather), `lat.md/tools.md` (Observations).
- Seed: `1`. Probe method: `createRun({ seed: '1' })` + `invokeTool('get_observation')`.

## What works

- Today's radiation and wind are in the observation every day:
  `src/farmbench/engine/observe-views.ts#projectWeatherView` publishes
  `solarMj`/`windMs` (type at `src/farmbench/engine/observe.ts#Observation`, lines
  3040-3048), resolved by `src/farmbench/engine/weather.ts#weatherForStateRead`
  from the run seed and climate regime.
- Before conversion the agent can inspect the economics with read-only tools:
  `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`
  publishes `energyEconomics` (`capitalCentsPerAcre`, `annualRevenueCentsPerAcre`,
  `paybackYears`, `navDeltaCentsPerAcre`) and `energyWeather` (today's
  `solarMjToday`/`windMs` from `regimeWeatherForDay`).
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  registers `get_power_status`, which publishes the engine tariff
  (`buyCentsPerKwh: 8`, `tariffCentsPerKwh: 8`), `gridExportShare: 0.5` and
  `settlementDueDay: 365` (probe output on the opening state).

## What is broken or missing for an AI agent

1. **No energy orientation in `buildObservation`.** The observation carries
   `diversified` only as `{events, energySites, digesters}` counts, and only when
   the extended seam already exists (`src/farmbench/engine/observe.ts#buildObservation`,
   lines 3035-3039 and 4590-4598). Capacity, contract terms, decommission
   liability, settlement day and the power tariff are absent. The `energyExport`
   slice appears only when the export meter is already positive
   (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, lines
   1790-1801), so it cannot orient a first conversion.
2. **The energy lever can be crowded out.** `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES`
   marks `energy` available whenever a field exists (case at lines 587-589), but
   relevance is 0 until a diversified enterprise is active (lines 871-874), and
   `buildObservation` keeps only the top eight by relevance
   (`src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES`). Probe at the
   opening state (seed 1) returned
   `sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe`
   - no `energy`. An agent that never calls `get_profit_levers` never sees the
   lever.
3. **No season-to-date resource readout.** The only place the 365-day solar sum
   is computed is inside the settlement handler
   (`src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`,
   lines 267-283). `EnergySite.lastSettledSolarMjTotal` is written
   (`src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`, line
   1048) and validated (`.../state/invariants-extra.ts#assertDiversifiedState`)
   but never read by a tool or observation. The agent sees one day of weather at
   a time and cannot see whether the season is on pace for the contract.
4. **Decommission liability is not observed.** `diversifiedDecommissionLiabilityCents`
   is published only by `get_enterprise_status` (diversification.ts line 553);
   no observation, alert or deadline carries it.

## Fix

- Add an `energy` observation slice (in `src/farmbench/engine/observe-views.ts#buildObservationTail`)
  when `state.extendedSystems?.diversified` exists OR a convertible field
  exists: per site `{id, technology, acres, capacityKw, condition, conditionFactor,
  settlementDueDay, lastSettledYearIndex, decommissionLiabilityCents,
  enablingTools: ['settle_energy_contracts', 'sell_power_export']}`, plus a
  farm total from `diversifiedDecommissionLiabilityCents`.
- Persist a season-to-date solar/wind accumulator (or compute it in a read-only
  quote tool using `energySeasonSolarMjTotal` up to `clock.day`) and publish
  projected contracted kWh and revenue beside it.
- Give the `energy` lever a non-zero relevance when no energy site exists
  (`opportunityRelevance`, `src/farmbench/engine/profit-opportunities.ts`), so
  the top-eight slice can surface it.
- Fix the day-360 observation crash first (see stage 8); otherwise no last-week
  orientation is possible at all.
