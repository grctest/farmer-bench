# Findings and fixes - solar/wind electricity (re-run)

Severity: **Critical** blocks the loop outright; **High** makes the lens
unusable or value-destructive; **Medium** is a real defect with a workaround;
**Low** is an honesty/consistency gap.

Evidence is either a file/symbol caller chain (**source**) or a fixed-seed
public-dispatcher probe (**probe**, `createRun({seed:'1'})` -> `createSession` ->
`invokeTool`, Bun 1.4.5). No test suite was run. Re-run note: the Dec 16 F53-1
(energy structure sellable through `sell_structure`) is fixed -
`src/farmbench/tools/registry/structures.ts#structureInUse` now refuses with
`retire_enterprise`, probed with `PRECONDITION_FAILED` "structure backs an
energy site".

## Critical

### F53-1 - `buildObservation` throws from day 360 to day 365, blocking the only settlement window
- **Source:** `src/farmbench/engine/observe.ts#v6ObservationViews` lines 568-570
  calls `dailyWeather(seed, clock.day + offset)` for offsets 0..6 with no year
  wrap; `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`
  lines 1728-1733 passes `clock.day + 1` as `targetDay`; both are reached from
  `src/farmbench/engine/observe.ts#buildObservation` and therefore from
  `src/farmbench/providers/prompt.ts#buildDayPrompt` (line 523
  `cachedObservation`).
- **Probe (seed 1):** `get_observation` day 359 = OK; day 360 =
  `HARNESS_ERROR: day must be between 1 and 365` (stack: `dailyWeather` ->
  `v6ObservationViews`); day 365 = `HARNESS_ERROR: targetDay must be between 1
  and 365` (stack: `forecastWeather` -> `forecastWeatherWithConfidence` ->
  `environmentalReadinessAlerts`).
- **Fix:** wrap to the next year with
  `((clock.day + offset - 1) % 365) + 1` and
  `yearIndex + floor((clock.day - 1 + offset) / 365)` (or use
  `src/farmbench/engine/clock.ts#clockAtTick` / `src/farmbench/core/calendar.ts#absoluteRunDay`),
  then pass the wrapped day/year into `weatherForRunDay`/`forecastWeatherWithConfidence`.
  Add a day-359..365 `get_observation` regression.

## High

### F53-2 - Annual energy revenue is a manual, day-365-only call with no deadline, alert or Night hook
- **Source:** the only caller of
  `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` is
  `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`;
  no system in `src/farmbench/engine/systems.ts` or the finance Night order calls
  it, and no `DeadlineObservation` or alert names it
  (`src/farmbench/engine/observe-alerts.ts`, `src/farmbench/engine/observe.ts`
  carry no energy deadline).
- **Probe (seed 1):** before day 365 the tool returns `NOT_DUE`; at day 365 it
  returns `OK` with 69,984c. Missing the day loses the whole year.
- **Fix:** add a Night settlement pass on day 365, or a deadline row plus an
  alert with `enablingTool: 'settle_energy_contracts'` and the export follow-up.

### F53-3 - Settlement pays a full 365-day season regardless of installation day
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`
  never reads `EnergySite.installedDay`; `src/farmbench/tools/registry/diversification.ts#settle_energy_contracts`
  sums days 1..365 via `energySeasonSolarMjTotal(ENERGY_SETTLEMENT_DAYS)`.
- **Probe (seed 1):** installing on day 1 and installing on day 365 both settled
  `revenueCents: 69984` (solar total 6561.5 MJ). A same-day conversion collects a
  whole season of resource.
- **Fix:** prorate by elapsed days since installation (and average wind over
  elapsed days), or refuse settlement until 365 days of operation.

### F53-4 - One-year NAV is always negative, contradicting the "this-year profit" claim
- **Source:** `ENERGY_ECONOMICS` capital 900,000c/acre vs `ENERGY_METER_PROFILES`
  and `catalogPowerPrices`; `DIVERSIFIED_RESALE_SHARE = 0.6`,
  `DIVERSIFIED_DECOMMISSION_SHARE = 0.1`
  (`src/farmbench/engine/diversified-enterprises.ts`, lines 83-102, 266-268).
  `lat.md/enterprise-economics.md` (Diversified enterprises) calls these
  "this-year profit enterprises".
- **Probe (seed 1):** NAV -450,000c at conversion, +69,984c contract, +69,992c
  export = **-310,024c** for one acre; `get_enterprise_status` reports
  `paybackYears: 7.5`. A 365-day run cannot recover the capital.
- **Fix:** rebalance capital/tariff or document energy as multi-year; stop
  ranking it as a this-year lever.

### F53-5 - A staged conversion idles the whole field and cannot be extended
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`
  sets `field.energyUse` unconditionally (lines 785-793) and refuses any later
  call on the same field (lines 702-704); the agronomy gate
  (`src/farmbench/engine/agronomy.ts`, lines 1332-1338 and 2091-2098) skips the
  whole field.
- **Probe (seed 1):** `acres: 1` on F-001 (40 acres) produced `site.acres: 1`,
  `staged: true`, and `field.energyUse` on the whole 40-acre field; a second
  conversion returned `ALREADY_CONVERTED`.
- **Fix:** store `convertedAcres` on `energyUse` and skip only that share, or
  refuse staging; allow capacity expansion on an existing site.

## Medium

### F53-6 - Conversion ignores competing field enterprises that refuse energy fields
- **Source:** `convertFieldToEnergy` checks only `cropStand` and `energyUse`
  (lines 692-708), while
  `src/farmbench/engine/animal-enterprises.ts#buildFishPond` (line 321),
  `src/farmbench/engine/perennial-blocks.ts#establishBlock` (lines 427-428),
  `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`
  (line 224), `src/farmbench/engine/transplants.ts#useTransplantBatch`
  (line 470) and `src/farmbench/engine/housing.ts#assignPasture` (line 600) all
  refuse an energy field. `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`
  checks only `enterpriseUse` (line 230, selection line 810).
- **Fix:** mirror those checks in `convertFieldToEnergy` with the same enabling
  tools, or establish a single `assertFieldAvailableForEnterprise` authority.

### F53-7 - Retirement leaves the capital asset on the ledger and books proceeds as income
- **Source:** conversion debits `equipment` (lines 757-766);
  `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise`
  (lines 1407-1548) removes the structure, pays proceeds to `other_income` and
  discharges the payable, but never credits `equipment`.
- **Probe (seed 1):** after retire, `equipment` balance is still 900,000c, AP 0,
  cash 9,550,000c, NAV unchanged at 22,169,000c.
- **Fix:** credit `equipment` for the site's capital basis and book proceeds
  against that basis, leaving only the real gain/loss in income.

### F53-8 - The export half is a second manual call and is not priced in NAV
- **Source:** `settleEnergyContracts` credits `creditPowerExportMeter`
  (lines 1060-1065); cash comes only from
  `src/farmbench/engine/power-system.ts#settlePowerExport` (lines 632-757),
  which refuses `GRID_DOWN` and is not part of NAV
  (`src/farmbench/engine/scoring.ts#computeNav` has no export-meter bucket).
- **Probe (seed 1):** contract settlement paid 69,984c and left 8,749 kWh on the
  meter worth a further 69,992c; only the explicit `sell_power_export` call
  realized it.
- **Fix:** settle the meter in the settlement transaction or price pending
  meter kWh as a receivable in NAV, and alert when grid-down strands it.

### F53-9 - Energy structures have no direct repair path
- **Source:** `src/farmbench/tools/registry/machinery-repair.ts#repair_structure`
  requires a completed construct order bound to the same structure and loader
  (lines 522-560); energy sites are created without
  `lastConstructWorkOrderId`/`constructReady`, and the construct order path
  returns `FIELD_IS_ENERGY_SITE` on the energy field
  (`src/farmbench/tools/registry-work-orders.ts`, lines 964-966). Wear is
  `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`
  (0.5 points per 30 days).
- **Fix:** let `repair_structure` price an energy site directly, or exempt
  energy-structure construct orders from the field energy gate.

### F53-10 - Energy discovery is incomplete and opportunity labels are wrong
- **Source:** `src/farmbench/engine/observe.ts#buildObservation` publishes only
  `{events, energySites, digesters}` counts (lines 3035-3039, 4590-4598) and an
  `energyExport` slice only once a meter exists
  (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`, lines
  1790-1801); `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable`
  keeps `energy` available on any field (lines 587-589) and relevance 0 until active
  (lines 871-874).
- **Probe (seed 1):** opening top-eight opportunities
  `sell_cull, poultry, crop, livestock_processing, herd, health, bootstrap_herd, buy_ppe`
  - no energy; after conversion at day 200 the first row was
  `{id: 'sell_power_export', tool: 'settle_energy_contracts'}` and `energy` was
  still advertised with `convert_field_to_energy`.
- **Fix:** add an energy observation slice with capacity, terms, settlement day
  and decommission; gate the `energy` lever on an unconverted field; point
  `sell_power_export` at `sell_power_export` once meter kWh exists and label the
  contract step separately.

## Low

### F53-11 - Weather fallback is undisclosed and mislabelled as state weather
- **Source:** `src/farmbench/tools/registry/diversification.ts#regimeWeatherForDay`
  catches and returns `undefined` (lines 60-74);
  `src/farmbench/engine/diversified-enterprises.ts#energySeasonSolarMjTotal`
  substitutes `fallbackClearSkySolarMj` (lines 857-883); the tool still reports
  `weatherSource: 'state'` (diversification.ts line 290).
- **Fix:** return `weatherSource: 'state' | 'fallback'` and a fallback-day count.

### F53-12 - Metered payback and the shortfall note have no live callers
- **Source:** `energyPaybackYears` is called only without a site
  (`src/farmbench/tools/registry/diversification.ts`, line 458;
  `diversified-enterprises.ts`, line 834), so its metered branch (lines 393-424)
  is test-only; `energyShortfallLoadSheddingNote` (lines 1102-1120) has no caller
  in `src/` or `tests/`; `lastSettledSolarMjTotal` is written (line 1048) and
  validated but never read.
- **Fix:** call the site-aware payback from `get_enterprise_status`, delete or
  wire the shortfall note, and publish or drop `lastSettledSolarMjTotal`.

### F53-13 - Energy constants sit outside the provisional/source registers
- **Source:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`,
  `ENERGY_METER_PROFILES`, `ENERGY_CONTRACTED_FLOOR_SHARE`,
  `ENERGY_GRID_EXPORT_SHARE`, `DIVERSIFIED_RESALE_SHARE`,
  `DIVERSIFIED_DECOMMISSION_SHARE`, and `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH`/`POWER_EXPORT_CENTS_PER_KWH`
  have no row in `src/farmbench/catalog/provisional.ts#PROVISIONAL_REGISTER` or
  `src/farmbench/catalog/source-register.ts#SOURCE_REGISTER`.
- **Fix:** register them with owner, tolerance and limitation notes.

### F53-14 - A fallback alias claims a handler argument that does not exist
- **Source:** `src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS`
  line 94 declares `convert_field_to_energy: ['technology', 'site']`, but
  `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` reads
  `fieldId`/`field_id`; the hand-written schema
  (`src/farmbench/tools/registry/diversification.ts`, lines 199-227) rejects
  `site`.
- **Fix:** drop `site` or implement it in both handler and schema.

### F53-15 - The diversified invariant does not cross-check the lifecycle
- **Source:** `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`
  (lines 261-348) bounds meter values but does not require unique energy-site
  ids, a matching structure, or `field.energyUse` parity.
- **Fix:** add those checks; a duplicate site id would otherwise share one
  structure and one settlement stamp.

### F53-16 - Wind is dominated by solar and floors at 40% in dead calm
- **Source:** `ENERGY_ECONOMICS.wind` 1,400,000c vs solar 900,000c;
  `ENERGY_METER_PROFILES.wind` 6 kW/acre at PR 0.35 versus solar 12 at 0.8;
  `windResourceMultiplier` clamps to at least 0.4 (lines 144-147).
- **Probe (seed 1):** the settlement reported `windMultiplier: 0.694`; wind
  generation is 6 x 0.35 x 8,760 x 0.694 = 12,767 kWh (~102,136c at 8c) versus
  solar's 139,976c on 64% of the capital.
- **Fix:** rebalance wind capital/profile or use a real power curve that reaches
  zero below cut-in.

## Passing checks (no finding)

- Caller-supplied prices do not move cash: `convert_field_to_energy` and
  `settle_energy_contracts` reject `priceCents` with `VALIDATION_ERROR`;
  `sell_power_export` echoes `priceCents`/`tariffCentsPerKwh`/`exportKwh` in
  `ignoredArgs` and pays the engine tariff (probed).
- Radiation is consumed by settlement: `regimeWeatherForDay` ->
  `energySeasonSolarMjTotal` -> `settleEnergyContracts`; a different
  `weatherSeed` changed revenue 69,984c -> 59,888c (probed).
- Contracted floor is real: zero season solar paid 24,000c (probed).
- Contracted and export shares are disjoint and sum to generated kWh
  (`contractedKwh + exportKwh === kwhGenerated`, probed 8,748 + 8,749 = 17,497).
- Settlement is once per site-year behind a ledger once key; a replay returns
  `ALREADY_SETTLED` (source and committed unit test).
- Decommission is booked once, read once by NAV and discharged once by
  `retire_enterprise` with real cash (probed).
- The energy structure cannot be sold while the site is live (probed; prior
  run's finding is fixed).
- Crop development and field work stop on a converted field (source:
  `agronomy.ts`, `registry-work-orders.ts`).
