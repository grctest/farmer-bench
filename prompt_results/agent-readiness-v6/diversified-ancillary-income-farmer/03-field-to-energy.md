# Stage 3 - Field-to-energy

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed**.

## Scope

Convert an eligible field to solar/wind, verify capital, structure and NAV entries, confirm the
field stops crop development, settle the annual contract from weather, and settle metered grid
export - establishing which export tool is canonical and whether the pair can settle twice.

## Tool surface

| Tool | Domain / phase | Registration | Availability | Handler -> engine |
| --- | --- | --- | --- | --- |
| `convert_field_to_energy` | markets / `M/A/E` | `diversification.ts#diversificationToolEntries` order 131 | none | `convertFieldToEnergy` |
| `settle_energy_contracts` | markets / `M/A/E` | order 132 | none | `settleEnergyContracts` |
| `sell_power_export` | markets / `M/A/E` | order 132.4 | none | `settlePowerExportTool(..., alias=false)` -> `settlePowerExport` |
| `settle_power_export` | markets / `M/A/E` | order 132.5 | none | `settlePowerExportTool(..., alias=true)` -> `settlePowerExport` |

`convert_field_to_energy` is the only hand-written schema in this group: it declares
`technology` (enum solar/wind, required), `fieldId`/`field_id` (one required through `allOf`),
`acres`, and `dry_run`. `retire_enterprise` (stage 6) is the exit.

## Trace

### `convert_field_to_energy`

- **Exact schema:** hand-written `inputSchema` in `diversification.ts`; `TOOL_REGISTRY` keeps it
  through `withDeclaredRequiredArgs`/`canonicalizeProviderSchema`. Committed shard shows
  `technology`, `field_id`, `acres`, `dry_run` (camel `fieldId` collapses to `field_id`).
- **Registration / availability:** one entry, `markets`, `M/A/E`, no predicate.
- **Handler:** `diversification.ts` -> `convertFieldToEnergy`.
- **Engine mutation:** refuses an existing `cropStand` (`FIELD_HAS_CROP`, names
  `terminate_crop`), an already-converted field, a 20-site cap, and insufficient cash (names
  `borrow_operating_line`); quotes acres * per-acre capital; posts `equipment` debit / `cash`
  credit with `energy-capital:` once key and a `losses`/`accounts_payable` decommission booking
  with `decommission-book:` once key; stamps `field.energyUse`; appends a structure with
  `resaleValueCents = 60%` of capital and a site record.
- **Eligibility gap:** the guard checks only whole-field `cropStand` and `energyUse`
  (F18-12). It does not refuse `perennialBlock`, zone stands (`field.zones[].cropStand`),
  fish ponds, `pastureAcres`, active intercrop, protected structures or `enterpriseUse`, even
  though those reverse paths all refuse an energy field.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** `field.energyUse` (`src/farmbench/engine/state/field-state.ts`),
  `extendedSystems.diversified.energySites`, and one `structures[]` row. Validated by
  `assertDiversifiedState` (site references a real field; capacity <= 10,000; performance ratio
  0..1; meter stamps bounded). `field.energyUse` itself has no invariant and no cross-check
  with a site (F18-22).
- **Observation / alert:** `get_enterprise_status` per-site condition/capacity/settlement day/
  decommission; observation count only.
- **Ledger / NAV settlement:** structure resale enters `structures` once; the decommission
  payable enters `obligations` once through `accounts_payable`; cash falls by capital.
- **Crop exclusion:** `src/farmbench/engine/agronomy.ts#createAgronomySystem` returns the field
  unchanged for `energyUse` on both the whole-field and zoned paths; `createOperationWorkOrder`
  refuses field work with `FIELD_IS_ENERGY_SITE`; pond/pasture/perennial/transplant/protected
  creators refuse energy fields.
- **Exact source symbols:** `convertFieldToEnergy`, `energyConversionQuote`,
  `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES`.
- **Evidence class:** source-verified.

### `settle_energy_contracts`

- **Exact schema:** generated; handler reads no arguments. Tool injects state-derived weather:
  `energySeasonSolarMjTotal(365, day => weatherForRunDay(...).solarMj)` and
  `windResourceMultiplier(windSeasonMeanMs(...))`; the caller cannot supply them.
- **Registration / availability:** one entry, `M/A/E`, no predicate.
- **Handler:** `settleEnergyContracts` with `EnergySettlementWeather`.
- **Engine mutation:** selects sites not settled this year and without the year once key;
  refuses `NOT_DUE` before day 365 (names itself), `NO_ENERGY_SITES` (names
  `convert_field_to_energy`) or `ALREADY_SETTLED`; meters each site once (solar total or wind
  8760 h * multiplier, times condition factor); pays the contracted (non-export) share at the
  catalog buy tariff with a 40%-of-contract floor, posts one `cash`/`other_income` entry per
  site-year behind `energy-settlement:` once keys; credits the export meter with the export
  share behind `power-export` sequence increments; stamps `lastSettledYearIndex` and meter
  readings.
- **No double payment:** contracted share is `kwh - exportKwh`; export share goes only to the
  export meter, settled once by `settlePowerExport`. Source arithmetic: paid = contracted*8 +
  export*8 = kwh*8 (plus any floor), never kwh*16.
- **Timing gap:** the season total always sums 365 days and `installedDay` is not consulted, so
  a site installed on day 300 receives a full-season settlement on day 365 (F18-13).
- **Scheduler / Night caller:** **none** - manual tool only.
- **Persisted state / invariants:** site `lastSettledYearIndex`, `lastSettledSolarMjTotal`,
  `lastSettledWindMultiplier`, `lastSettledKwhGenerated`, `lastSettledConditionFactor`; validated
  by `assertDiversifiedState`.
- **Observation / alert:** `energyExport` slice exists when the meter is positive; no deadline
  row for day 365 (F18-17).
- **Ledger / NAV settlement:** cash and `other_income` once per site-year; export meter is not a
  NAV asset (F18-19).
- **Evidence class:** source-verified.

### `sell_power_export` / `settle_power_export`

- **Canonical name:** `sell_power_export`. The tool's own description declares the canonical
  role and `settle_power_export` as an alias; result data carries
  `{canonicalTool: 'sell_power_export', aliasTool: 'settle_power_export'}` or `{aliasOf:
  'sell_power_export'}`. The alias is a **second registry entry**, not an entry in
  `TOOL_NAME_ALIASES` (which holds only env-name and consultation aliases), so `findTool` and
  `exportToolSchemas` treat both as tools.
- **Duplicate-settlement risk:** none found. Both invoke the same `settlePowerExport` with the
  same ledger once key `power-export-settlement:<year>:<creditSequence>` and the same
  `lastExportSequence` guard; settlement zeroes `exportMeterKwh`, so the second name sees
  `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE` (committed test
  `tests/unit/energy-fixes-export.test.ts` pins the alias behaviour, and
  `tests/energy-settlement.test.ts` pins `ALREADY_SETTLED` for both names).
- **Caller economics ignored:** `priceCents`, `tariffCentsPerKwh`, `exportKwh` are echoed in
  `ignoredArgs`; kWh and tariff come from `powerExportQuoteCents` over state.
- **Gates:** the lien gate `powerExportLienBlock` checks `power_export` plus every energy-site id
  with `lienSaleGuard` and names `release_lien`; `settlePowerExport` refuses a down grid
  (`GRID_DOWN`, mapped by the tool to `PRECONDITION_FAILED`) while preserving the meter.
- **Registration / availability:** both `M/A/E`, no predicate; both provider-visible.
- **Scheduler / Night caller:** none.
- **Persisted state / invariants:** `extendedSystems.power.exportMeterKwh`, `exportedKwh`,
  `exportCreditCents`, `exportCreditTotalCents`, `lastExportYearIndex/Day`,
  `exportCreditSequence`, `lastExportSequence`, bounded by `assertLeverageState`.
- **Observation / alert:** `energyExport` slice; `get_power_status` export quote.
- **Ledger / NAV settlement:** cash/`other_income` once per meter credit sequence.
- **Evidence class:** source-verified + committed-artifact (tests).

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
| --- | --- | --- | --- | --- |
| 1 | Each energy action is registered once (except the intentional export pair) and visible | source-verified | orders 131-132.5 | pass |
| 2 | Conversion is reachable from opening capital for at least one acre | source-verified | opening cash 10,000,000c; min stage 1 acre; solar 900,000c/acre | pass |
| 3 | Conversion refuses a crop stand and stops crop development | source-verified | `FIELD_HAS_CROP`; `agronomy.ts` energy exclusions | pass |
| 4 | Conversion refuses every other occupied-field seam | source-verified | no checks for block/pond/pasture/intercrop/protected/zones | **fail** (F18-12) |
| 5 | Structure enters NAV once and decommission payable enters NAV once | source-verified | `collectRawSums` structures; `outstandingObligationsCents` includes `accounts_payable` | pass |
| 6 | Capital is posted to the structure asset account | source-verified | `convertFieldToEnergy` debits `equipment` | **fail** (F18-16) |
| 7 | Annual settlement waits for day 365 | source-verified | `clock.day < ENERGY_SETTLEMENT_DAYS` -> `NOT_DUE` | pass |
| 8 | Annual settlement is prorated to the site's operating days | source-verified | `energySeasonSolarMjTotal(365)`; no `installedDay` read | **fail** (F18-13) |
| 9 | Each site-year settles once | source-verified | `energy-settlement:` once key + `lastSettledYearIndex` | pass |
10 | Weather is state-derived, not caller-supplied | source-verified | tool computes weather from `energyWeatherSeedForState`/`weatherForRunDay` | pass |
| 11 | The export pair cannot settle the same meter twice | source-verified + committed-artifact | shared handler and once key; `energy-fixes-export.test.ts` | pass (non-finding) |
| 12 | Export refuses a down grid without touching cash or meter | source-verified + committed-artifact | `GRID_DOWN` branch; test F-03 | pass |
| 13 | Metered export is represented in NAV | source-verified | no power/receivable bucket in `collectRawSums` | **fail** (F18-19, Low) |
| 14 | The day-365 settlement window is surfaced as a deadline | source-verified | no diversified deadline in `observe-alerts.ts#namedDeadlines` or `upcomingObligationItems` | **fail** (F18-17) |
| 15 | The business is profitable in-year | source-verified arithmetic | `energyNavDeltaCentsPerAcre`: solar -330,000c, wind -540,000c per acre; annual revenue is 120,000/160,000c | **no** - multi-year payback |

## Stage verdict

**Partially functional.** The conversion, crop exclusion, metered settlement, once-per-year
idempotency, export alias safety and dual-NAV accounting all exist in source. Field eligibility
is one-sided, settlement ignores installation date, the capital sits in the wrong ledger
account and is never disposed, and the only settlement window (day 365) has no deadline
surface. Economically the enterprise cannot pay back inside 365 days from its annual revenue.

## Notes / non-findings

- The export pair is a documented alias pair; the second registry entry is duplication of the
  *name*, not of settlement. The prompt's implementation notes already record it as re-verified.
- The agronomy early return for energy fields also skips `settleFieldWeatherAndSoil` even
  though its comment says "their soil still settles" (source-verified comment/code mismatch).
  Consequence is minor because no crop can grow there; recorded here rather than ranked.
- The contracted floor is paid even at zero generation; that is a published contract guarantee,
  not a mint (it is bounded by 20% of annual revenue).
