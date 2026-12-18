# Findings and fixes - net metering

Severity: **Critical / High / Medium / Low**. Every finding cites a file/symbol pair with its live-caller chain (or the explicit absence of one), plus committed-artifact evidence where it exists.

Probe register: **no runtime probe was executed** (operator compute constraint). Probe convention for a re-run is `--seed 1` through the dispatcher. Committed evidence cited below is the checked-in `docs/reference/scripted-year-baseline.json`.

| Id | Severity | Finding |
|---|---|---|
| F54-H1 | High | Export credit has a one-day manual window and is invisible to NAV |
| F54-H2 | High | Persona evidence is a proxy near-duplicate lens that never touches export |
| F54-H3 | High | Electricity is a catalogued but unbuyable, unconsumed input |
| F54-M1 | Medium | Standalone generator surplus advertises a settlement tool that cannot settle |
| F54-M2 | Medium | Grid outage does not gate irrigation pumping |
| F54-M3 | Medium | Three electricity price authorities; the catalog power price is never wired |
| F54-M4 | Medium | Outage is NAV-neutral by default; the persona lens prices an opt-in bucket |
| F54-M5 | Medium | Energy conversion is NAV-negative with a 7.5-8.75 year payback in a 365-day season |
| F54-M6 | Medium | A same-day energy conversion can settle a full season |
| F54-L1 | Low | Generator reserve hours and nightly burn use different denominators |
| F54-L2 | Low | Storm-outage notice names `report_grid_outage` as the recovery tool |
| F54-L3 | Low | `generator_refuel` deadline can fire with no generator installed |
| F54-L4 | Low | Utility supply shock and `generator` substitute target nothing orderable |
| F54-L5 | Low | Export quote shows a payable credit while the grid is down |
| F54-L6 | Low | Load-shedding note helper is an orphan advisory |
| F54-L7 | Low | Two independent outage draws are documented as one hazard |

---

## High

### F54-H1 - Export credit has a one-day manual settlement window and is invisible to NAV

- **Evidence:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_SETTLEMENT_DAYS` (`:280`) is 365; `#settleEnergyContracts` refuses with `NOT_DUE` while `clock.day < 365` (`:920-932`) and is the only caller of `creditPowerExportMeter` (`:1059-1065`). `src/farmbench/engine/power-system.ts#settlePowerExport` (`:632-757`) reads only `PowerState.exportMeterKwh` (`:607-610`) and zeroes it on sale (`:736`). Both tools are `M/A/E` only (`src/farmbench/tools/registry/diversification.ts`, `:258-320`). No Night pass calls either (repository-wide search finds only the tool handlers). `exportMeterKwh` is never read by `computeNav`/`forcedLiquidationNav`/`computeDetailedNav` (`src/farmbench/engine/scoring.ts` has no reference; fields declared at `power-system.ts`, `:40-53`).
- **Caller chain:** `convert_field_to_energy` -> day 365 `settle_energy_contracts` -> `creditPowerExportMeter` -> `sell_power_export`/`settle_power_export` -> `settlePowerExport` -> `postLedgerEntry(cash/other_income)`. Any missing link ends the chain with no value.
- **Effect:** In a one-year run the net-metering credit can exist only on the last day, only if the agent manually settles and sells, and it has no NAV or receivable fallback. Missing the final day forfeits the whole credit; an outage on that day blocks the sale (`:656-669`) while the meter stays stranded.
- **Fix:** Credit the meter continuously (per settlement or Night), carry it in NAV as a receivable, and auto-settle at the day-365 Night (or year rollover) with a notice naming any manual tool. Add a fixed-seed reference exercise (stage 8).

### F54-H2 - Persona evidence is a proxy near-duplicate lens that never touches export

- **Evidence:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#powerLens` (`:610-647`) sets `extendedSystems.power.availabilityFactor` directly and injects a synthetic `CF-POWER-LOT` with `productId: 'electricity'` (value 80,000 vs 10,000 cents). Lens 54 is `powerLens('54-net-metering-farmer', 'power availabilityFactor', 1, 0.55, ...)` (`:1476-1479`); lens 53 is the same helper at control 0.5 (`:1469-1475`). The committed artifact records lens 53 delta 1,320,000 and lens 54 delta 1,195,000 with the **same careful hash** (`docs/reference/scripted-year-baseline.json`, `:1375-1392`).
- **Reconciliation:** `auto_feeder.capitalCents` is 2,500,000 (`src/farmbench/engine/automation-profiles.ts`, `:61-71`); the availability write-down is `-round(capital x (1 - availability))` (`src/farmbench/engine/scoring.ts`, `:680-687`). 2,500,000 x 0.45 + 70,000 = 1,195,000 (lens 54); 2,500,000 x 0.50 + 70,000 = 1,320,000 (lens 53). The entire measured delta is the power bucket plus the lot mark.
- **Effect:** The committed evidence for this persona never exercises the export meter, tariff or settlement, and 53/54 are duplicates. A reader could believe net metering is proven when only the opt-in power bucket was priced.
- **Fix:** Replace lens 54 with a lens that credits the export meter and settles it (or mark `proxy: true` and rename it `power-availability-duplicate`), and add a dispatcher-based 365-day reference attempt for the real path.

### F54-H3 - Electricity is a catalogued but unbuyable, unconsumed input

- **Evidence:** `src/farmbench/catalog/data/products/utility.json` (`:5-16`) defines `electricity` at 12 c/kWh with `supplier_id: null`; no supplier policy in `src/farmbench/catalog/data/products/manifest.json` (`:46-151`) lists `utility`. `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` resolves the supplier at `:179-186` and returns `UNKNOWN_ID` when none matches; `src/farmbench/engine/input-market.ts#placeInputOrder` refuses a mismatched category at `:624-634`. The read still lists it: `src/farmbench/tools/registry/markets.ts#marketsToolEntries` quotes every product (`:2029-2057`) and `src/farmbench/tools/registry/market-input-quote.ts#inputMarketQuote` reports `available: 0` for a missing supplier (`:143-157`). No engine system consumes an electricity lot; the only other reference is the lens fixture (`lifecycle-drivers-environmental.ts`, `:637-643`).
- **Caller chain:** `get_input_market` -> `inputMarketQuote` (lists, available 0); `order_input` -> supplier lookup -> `UNKNOWN_ID` (or `VALIDATION_ERROR` with a named supplier) -> no lot -> no consumer.
- **Effect:** The persona's "buy electricity as an input" step is impossible, and the row implies a purchase path that does not exist. `INPUT_STOCK_CAPS.utility` (`input-market.ts`, `:274-285`) and `shock-grid-outage` (`supply-shocks/shocks.json`, `:55-71`) are dead configuration.
- **Fix:** Either add a `utility` supplier plus a real kWh-consumption seam (automation load, irrigation) and feed the catalog price into `catalogPowerPrices`, or delete the product, stock cap and shock and document electricity as a `utilities` expense plus the export meter.

---

## Medium

### F54-M1 - Standalone generator surplus advertises a settlement tool that cannot settle

- **Evidence:** `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` (`:589-595`) has no caller anywhere in `src/farmbench`; `standalonePowerSurplusKwh` (`:568-586`) is read only by status tools. `src/farmbench/tools/registry/operations.ts#get_power_status` (`:1031-1038`) returns `standaloneSurplus.enablingTool: 'settle_power_export'`; `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` returns `creditTool: 'sell_power_export'` beside "no public settlement tool" (`:544-551`).
- **Caller chain:** `get_power_status` -> hint `settle_power_export` -> `settlePowerExport` -> `NO_POWER_EXPORT` (meter 0) -> `settle_energy_contracts` -> `NO_ENERGY_SITES` -> `convert_field_to_energy`. The generator-only surplus is never credited.
- **Effect:** An agent with a generator but no energy site is told to call a sale tool that rejects with nothing to settle; the surplus is not a receivable.
- **Fix:** Add a once-keyed standalone credit inside the export action (or a separate tool) using `creditStandalonePowerSurplus`; otherwise remove the `enablingTool`/`creditTool` hints and state that only converted energy sites can export.

### F54-M2 - Grid outage does not gate irrigation pumping

- **Evidence:** `powerAvailable` (`src/farmbench/engine/power-system.ts`, `:233-242`) has no caller in `src/farmbench/engine/water-rights.ts` or the irrigation gates. `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (`:41-46`) checks only failed well/pump infrastructure; `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate` (`:2674-2707`) is the paired-unit gate. Irrigation settlement posts `utilities`/`cash` at `water-rights.ts` (`:2073-2080`).
- **Effect:** During a grid outage with no generator, irrigation still runs and still charges electricity - the largest live electricity cost ignores the power seam. The agent can neither be blocked nor benefit from backup power on this path.
- **Fix:** Read `powerAvailable` in the irrigation order gate and completion settlement; refuse with `POWER_UNAVAILABLE` naming `refuel_generator`/`buy_automation`, or model an off-grid pump explicitly.

### F54-M3 - Three electricity price authorities; the catalog power price is never wired

- **Evidence:** `src/farmbench/engine/power-system.ts` publishes `POWER_EXPORT_CENTS_PER_KWH = 8` and `POWER_BUY_CENTS_PER_KWH = 8` (`:57-60`); `catalogPowerPrices(prices?)` (`:69-87`) is called with no argument at every site (`power-system.ts`, `:611`; `diversified-enterprises.ts`, `:411`, `:962`, `:1023`). `utility.json` says 12 c/kWh (`:9`); `src/farmbench/catalog/data/water/water.json` says 12/11 (`:11`, `:22`) and `water-rights.ts#DEFAULT_ELECTRICITY_CENTS_PER_KWH` is 12 (`:104`).
- **Effect:** The same kWh has three prices depending on the code path; the electricity catalog row has no influence on settlement, and net metering pays 8 while the documented input price is 12.
- **Fix:** Feed the loaded catalog row into `catalogPowerPrices` (and the water tariff), or delete the optional parameter and publish one constant with its provenance.

### F54-M4 - Outage is NAV-neutral by default; the persona lens prices an opt-in bucket

- **Evidence:** `src/farmbench/engine/run-config.ts#powerAvailabilityBucketEnabled` is true only when `runConfig.enablePowerAvailabilityBucket === true` (`:304-307`); `applyPowerAvailabilityBucket` is a no-op otherwise (`power-system.ts`, `:217-230`); `environmentalQualityBreakdown` defaults a missing factor to 1 and prices 0 cents (`scoring.ts`, `:680-687`), with `ENVIRONMENTAL_QUALITY_PRODUCERS` marking the seam `optIn: true` (`:536-539`). The lens writes `availabilityFactor` directly (`lifecycle-drivers-environmental.ts`, `:617-619`) without setting the flag.
- **Effect:** Default 365-day runs show no NAV cost for an outage, while the committed persona evidence proves a NAV delta from a field normal runs never write. The demonstrated mechanic and the playable mechanic differ.
- **Fix:** Either enable the bucket by default for outages or stop citing the bucket as the net-metering payoff; make the lens set the run flag so it exercises the production path.

### F54-M5 - Energy conversion is NAV-negative with a 7.5-8.75 year payback in a 365-day season

- **Evidence:** `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS` sets solar 900,000 c/acre capital vs 120,000 c/acre annual revenue and wind 1,400,000 vs 160,000 (`:83-91`); `DIVERSIFIED_RESALE_SHARE` 0.6 and `DIVERSIFIED_DECOMMISSION_SHARE` 0.1 (`:266-268`); `energyNavDeltaCentsPerAcre` = resale + revenue - capital - decommission = -330,000 for solar (`:427-443`). Settlement happens once, at day 365 (`:280`, `:920-932`).
- **Effect:** A profit-seeking agent that converts a field loses roughly 330,000 cents of holding NAV per acre even when it settles and sells in the same year. The loop is reachable but rationally dominated, so an AI agent optimizing NAV will never play it.
- **Fix:** Rebalance the energy economics for a one-year horizon (higher annual revenue, partial-year proration, or a capitalized revenue receivable) or accept and document that conversion is a multi-year investment outside the scored horizon.

### F54-M6 - A same-day energy conversion can settle a full season

- **Evidence:** `settleEnergyContracts`'s `due` filter checks `lastSettledYearIndex` and the once key only (`diversified-enterprises.ts`, `:903-910`); the day gate is global (`:920-932`); `installedDay` is never compared. The comment claims "day-1 hindsight cannot bank a season of weather" (`:920-921`).
- **Effect:** Convert a field on day 365 and settle immediately: the site never operated, yet it receives a full season of irradiation, contracted revenue and export meter credit. It is not profitable (F54-M5) but it is an accounting inconsistency and a replay-semantics hole.
- **Fix:** Require `installedDay < clock.day` or prorate the season by days installed; include the install day in the settlement once key.

---

## Low

### F54-L1 - Generator reserve hours and nightly burn use different denominators

- **Evidence:** `src/farmbench/engine/power-system.ts#generatorReserveHoursForState` divides fuel by installed automation load (`:173-179`); `generatorBurnForNight`/`generatorNightFuelLitres` burn by generator capacity (`:332-354`).
- **Effect:** The observed reserve hours and the actual nights of autonomy disagree whenever load != generator kW - the agent plans on one number and burns another.
- **Fix:** Derive both from `generatorNightFuelLitres` (capacity-based) or change burn to load-based.

### F54-L2 - Storm-outage notice names `report_grid_outage` as the recovery tool

- **Evidence:** `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps `STORM_GRID_OUTAGE -> 'report_grid_outage'` (`:4467`); the event already reported the outage (`src/farmbench/engine/events.ts`, `:1144-1176`); a repeat returns `PRECONDITION_FAILED` from `ALREADY_OUT` (`operations.ts`, `:962-968`; `power-system.ts`, `:275-286`).
- **Effect:** The hint leads an agent into a rejected call; the real recovery is `refuel_generator` or `get_power_status`.
- **Fix:** Map the code to `refuel_generator` when a generator exists, else `get_power_status` (or `buy_automation`).

### F54-L3 - `generator_refuel` deadline can fire with no generator installed

- **Evidence:** `namedDeadlines` pushes `generator_refuel` whenever `power.generatorFuelL <= 0` (`observe-alerts.ts`, `:955-964`); `reportGridOutage` creates the seam with `generatorKw: 0`, `generatorFuelL: 0` (`power-system.ts`, `:312-318`); `refuel_generator` returns `UNKNOWN_ID` when `power === undefined || generatorKw <= 0` (`infrastructure.ts`, `:780-787`).
- **Effect:** Every outage on a generator-less farm publishes a deadline whose tool cannot run.
- **Fix:** Gate the deadline on `generatorKw > 0`; otherwise point at `buy_automation`.

### F54-L4 - Utility supply shock and `generator` substitute target nothing orderable

- **Evidence:** `src/farmbench/catalog/data/supply-shocks/shocks.json` (`:55-71`) targets `utility` with substitute `generator`; no supplier offers `utility` (`manifest.json`, `:46-151`) and `generator` is not a product id (it is an infrastructure/automation asset kind - `INFRASTRUCTURE_ASSET_KINDS`, `land-water.md#Farm utilities`).
- **Effect:** The shock can never ration an order or offer a real substitute; the design doc's supply-shock coverage check passes a category with no orderable product.
- **Fix:** Bind the shock to a real product and a real substitute, or remove it with the electricity row.

### F54-L5 - Export quote shows a payable credit while the grid is down

- **Evidence:** `powerExportQuoteCents` does not read `gridUp` (`power-system.ts`, `:598-618`); `settlePowerExport` refuses when `!power.gridUp` (`:656-669`); `get_power_status` publishes `exportQuote` unconditionally (`operations.ts`, `:1018`).
- **Effect:** The read promises a credit the sale will refuse; the agent learns the grid-down condition only from the rejection.
- **Fix:** Add a `gridDown` flag (or zero the payable quote with a reason) to the quote while keeping the meter visible.

### F54-L6 - Load-shedding note helper is an orphan advisory

- **Evidence:** `src/farmbench/engine/diversified-enterprises.ts#energyShortfallLoadSheddingNote` (`:1098-1120`) and `src/farmbench/engine/power-system.ts#powerLoadSheddingPolicy` (`:770-785`) have no tool or tick caller (repository-wide search finds only their own definitions and the note calling the policy).
- **Effect:** A published policy readout that no agent can see - the documented load-shedding story lives only in docs.
- **Fix:** Surface it through `get_power_status`, or delete it and keep `POWER_LOAD_SHEDDING_MODE` as the single documented constant.

### F54-L7 - Two independent outage draws are documented as one hazard

- **Evidence:** `src/farmbench/engine/events.ts` adds `GRID_OUTAGE_ANNUAL_PROBABILITY = 0.25` as a separate background roll (`:93-97`, `:1246-1256`) on top of the catalog `power_outage` event at 0.20 (`src/farmbench/catalog/data/events/events.json`, `:302-306`). `lat.md/events-markets.md` and `lat.md/weather.md` publish only the catalog number; `get_power_status` mentions the extra roll (`operations.ts`, `:1022-1027`).
- **Effect:** The effective annual outage chance is higher than the published hazard, and two code paths can create the same outage state.
- **Fix:** Merge into one annual draw (or publish the combined probability and precedence rule in the docs).

---

## Passing checks (no finding)

- `powerAvailable` is a live gate for automation, security, herd work, digester and the paused-asset observation (`power-system.ts`, `:233-242`; callers listed in stage 2).
- `reportGridOutage` and `advancePowerNight` mutate state; `advancePowerNight` posts priced generator fuel through a balanced `utilities`/`cash` entry (`power-system.ts`, `:370-391`) and is called on every Night from `runNightAutomations` (`automation.ts`, `:859`).
- `irrigationEnergyCostCents` has a live settlement caller and posts a real `utilities` debit (`water-rights.ts`, `:1913-1932`, `:2073-2080`).
- Metered export settles once at the engine tariff, ignores caller prices, refuses during an outage, and is lien-gated (`diversification.ts`, `:98-143`; `power-system.ts`, `:632-757`).
- Caller price aliases are filtered from the provider schema (`input-schema-fallbacks.ts`, `:752-762`, `:1401-1420`).
