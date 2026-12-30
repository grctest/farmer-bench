# 3. Field-to-energy

## Header

- **Seed:** `1`, fixed-seed public-dispatcher probe executed (`probes/probe-18-field-to-energy.ts`).
- **Ruleset:** `realism_v1`. **Opening:** canonical `standard`. **Horizon:** 365 days / 1,460 ticks.
- **Evidence classes:** `source-verified`; `source-derived arithmetic`; `runtime-probed` (seed `1`).

## Scope

`convert_field_to_energy`, `settle_energy_contracts`, `sell_power_export` or `settle_power_export`; verify field eligibility, capital/structure/NAV entries, crop-development exclusion, weather-derived revenue, once-per-year settlement, and decommissioning liability. Determine which power-export tool is canonical and whether the other is an alias or duplicate settlement risk.

## Evidence matrix

| Gate | Tool / action | Schema & registration | Availability predicate | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed — convert | `convert_field_to_energy` (order 131, `markets`, `M/A/E`) | fallback cross-fixes `technology`; one registration | phase M/A/E only | handler → `convertFieldToEnergy(state, fieldId, technology, clock, acres)` | none (sync) | writes `fields[].energyUse`, `extendedSystems.diversified.energySites`, `structures` (`ENERGY-<year>-<n>`), `ledger`, `finance.cashCents` | returns `siteId`, `acres`, `staged`, `capitalCents`, `annualRevenueCents`, `navDeltaCents`, `decommissionLiabilityCents` | `equipment`/`cash` and `losses`/`accounts_payable` postings, both once-keyed (`energy-capital:`, `decommission-booking:`) | `diversifiedToolEntries`; `convertFieldToEnergy`; `energyConversionQuote` | source-verified; runtime-probed |
| Reachable — eligibility | field state | `fieldId`, `technology`, optional `acres` | `field.cropStand === undefined` (`FIELD_HAS_CROP` → `terminate_crop`); `field.energyUse === undefined` (`ALREADY_CONVERTED`); not occupied (`FIELD_OCCUPIED`); ≤ `MAX_ENERGY_SITES` (20) | `convertFieldToEnergy` | none | `assertDiversifiedState` | specific codes with enabling tools | none | `convertFieldToEnergy`; `MAX_ENERGY_SITES` | source-verified |
| Reachable — capital | cash affordability | — | `cashCents ≥ capitalCents` (full field or staged acres) else `INSUFFICIENT_FUNDS` with `minStageAcres` and `borrow_operating_line` | `convertFieldToEnergy` | none | — | `INSUFFICIENT_FUNDS`, `requiredCents`, `cashCents`, `maxLineCents` | none | `convertFieldToEnergy` | source-verified; runtime-probed (10-acre staged → `OK`); 40-acre solar 36,000,000 c exceeds opening cash (source-derived arithmetic) |
| Effective — crop exclusion | whole-field `energyUse` | — | any field with `field.energyUse !== undefined` refused | `registry-work-orders.ts` (`FIELD_IS_ENERGY_SITE`), `createAgronomySystem` skips energy fields | none | `field.energyUse` set for the whole field even when `staged: true` | `FIELD_IS_ENERGY_SITE` | none | `convertFieldToEnergy`; `registry-work-orders.ts` | source-verified; runtime-probed (F18-03) |
| Effective — lifecycle booking | decommission liability | — | 10% of capital (`DIVERSIFIED_DECOMMISSION_SHARE`) | `convertFieldToEnergy` | none | `accounts_payable` + `losses` | `decommissionLiabilityTotalCents` | `decommission-booking:<site>` once key | `convertFieldToEnergy`; `DIVERSIFIED_DECOMMISSION_SHARE` | source-verified; runtime-probed |
| Exposed — settle | `settle_energy_contracts` (order 132, `markets`, `M/A/E`) | fallback schema | phase M/A/E | handler → `settleEnergyContracts(state, clock, weather)` | `settleEnergyAtYearEndNight` in `systems.ts` runs on day 365 night in the `finance` tick slot | sets `site.lastSettledYearIndex`, meter via `creditPowerExportMeter` | returns `revenueCents`, `kwhGenerated`, `contractedKwh`, `exportKwh`, `exportTariffCentsPerKwh`, `operatingFractions` | once keyed `energy-settlement:<site>:<year>`; `cash`/`other_income`; export meter credit | `settleEnergyContracts`; `settleEnergyAtYearEndNight` | source-verified; runtime-probed |
| Reachable — annual gate | due day | — | `clock.day ≥ 365` else `NOT_DUE` (`settlementDueDay`, `currentDay`); no sites → `NO_ENERGY_SITES`; already settled → `ALREADY_SETTLED` | `settleEnergyContracts` |  | `lastSettledYearIndex` | codes as above | none | `settleEnergyContracts`; `ENERGY_SETTLEMENT_DAYS` | source-verified; runtime-probed |
| Effective — metered revenue | weather-derived kWh | — | solar: `capacityKw × performanceRatio × solarMj / 3.6`; wind: bounded wind multiplier; contracted floor share 0.4; export share 0.5; 8 c/kWh | `settleEnergyContracts` → `creditPowerExportMeter` | Night auto-settlement | stores `lastSettledSolarMjTotal`, `lastSettledKwhGenerated`, `lastSettledWindMultiplier`, `lastSettledConditionFactor` | `energyWeather` in `get_enterprise_status` | revenue credited only from metered kWh, never a flat annual figure | `energyKwhForDay`; `ENERGY_METER_PROFILES`; `ENERGY_CONTRACTED_FLOOR_SHARE`; `ENERGY_GRID_EXPORT_SHARE` | source-verified; runtime-probed (day-365 revenue 519,648 c) |
| Effective — lien gate | pledged site | — | `lienSaleGuard(applications, site.id)` before any posting/meter credit | `settleEnergyContracts` | none | — | `SALE_REQUIRES_LIEN_RELEASE` (`enablingTool: pay_off_lien`) | none | `lienSaleGuard` | source-verified; runtime-probed |
| Exposed — export | `sell_power_export` (order 132.4) **canonical**; `settle_power_export` (132.5) **alias** | both registered, same input schema | phase M/A/E | both → `settlePowerExportTool` → `settlePowerExport`; reads `powerExportQuoteCents` (never caller price/kWh), echoes `ignoredArgs` | none | meter decreases; `lastExportDay` | `exportQuote` in `get_power_status`; `aliasOf` on alias result | shares `power-export-settlement:<year>:<sequence>` once key | `power-system.ts#settlePowerExport`; `powerExportQuoteCents` | source-verified; runtime-probed |
| Observable | `get_enterprise_status` / `get_power_status` | phase `*` | always | read-only | none | — | `energyEconomics`, `energySiteStatus`, `energyWeather`, `exportQuote` | — | `get_enterprise_status`; `get_power_status` | source-verified; runtime-probed |

## Complete trace

1. `convert_field_to_energy` → `energyConversionQuote` (acres default field acres, min 1, clamped to field acres, `staged` true when `acres` supplied and less than field acres) → checks `field.cropStand`, `field.energyUse`, occupancy, `MAX_ENERGY_SITES`, cash.
2. Posts `equipment` / `cash` (capital) and `losses` / `accounts_payable` (10% decommission) once keyed; appends `ENERGY-<year>-<n>` structure with `resaleValueCents = 60%` of capital; sets `field.energyUse` (whole field).
3. `settle_energy_contracts`: filters unsettled sites for `clock.yearIndex`; returns `NO_ENERGY_SITES`, `ALREADY_SETTLED`, or `NOT_DUE` (day < 365); runs `lienSaleGuard`; computes weather-metered kWh, contracted on-farm share and export share; posts revenue once keyed; credits the export meter via `creditPowerExportMeter`; records settlement metadata.
4. `sell_power_export` / alias `settle_power_export`: `powerExportQuoteCents(state)` gives `exportableKwh` and 8 c/kWh; both names settle the same meter with a shared `power-export-settlement:<year>:<sequence>` once key; caller-supplied `priceCents`/`exportKwh` are echoed as `ignoredArgs`.
5. `get_enterprise_status` reports the site, economics and weather; `get_power_status` reports the export quote and meter.
6. Night: `settleEnergyAtYearEndNight` runs once on day 365 night inside the `finance` tick slot (no duplicate with a manual day-365 call because of the same once keys).
7. `retire_enterprise target=energy` → `retireDiversifiedEnterprise`: proceeds at 60% resale, discharges the site-specific `accounts_payable` decommission (cash-gated), deletes the structure and clears `field.energyUse`.

## Probe evidence (seed `1`, `probes/probe-18-field-to-energy.ts`)

- `CONVERT_SOLAR`: day 95, `F-001`, solar, `acres: 10` → `OK`, `staged: true`, capital 9,000,000 c, annual revenue 1,200,000 c, `decommissionLiabilityCents: 900000`, `navDeltaCents: -3300000`, structure `ENERGY-0-1`, `field.energyUse` set. By source-derived arithmetic a full 40-acre solar conversion costs 36,000,000 c, above the opening 10,000,000 c cash.
- `PLANT_ON_ENERGY_FIELD` → `FIELD_IS_ENERGY_SITE`.
- `SETTLE_EARLY` (day 95) → `NOT_DUE` (`settlementDueDay: 365`).
- `SETTLE_DAY365` → `OK`: `revenueCents 519648`, `kwhGenerated 129912`, `contractedKwh 64956`, `exportKwh 64956`, tariff 8 c/kWh; no automatic duplicate.
- `SELL_POWER_EXPORT` → `OK`: 64,956 kWh, credit 519,648 c; then `settle_power_export` alias → `NOTHING_TO_SETTLE`; `settle_energy_contracts` again → `ALREADY_SETTLED`.
- Alias-first probe: `settle_power_export` → `OK` with `aliasOf: 'sell_power_export'`, `ignoredArgs: ['priceCents','exportKwh']`, credit 519,648 c; `sell_power_export` afterwards → `NO_POWER_EXPORT`.
- `STAGED_CONVERT` (wind, 5 of 40 acres) → `OK`, `staged: true`, capital 7,000,000 c, annual revenue 800,000 c; `STAGED_PLANT_REMAINING` → `FIELD_IS_ENERGY_SITE` (F18-03).
- `RETIRE_ENERGY` → `OK`: `realizedProceedsCents 5400000`, `decommissionCashPaidCents 900000`, `unpaidDecommissionCents 0`, structure removed, `energyUse` cleared; repeat → `NOT_FOUND`. `payableBeforeCents: 900000`.
- `LIEN_SETTLE_BLOCK`: `pledge_collateral` on `ENERGY-0-1` → `OK`; day-365 settle → `SALE_REQUIRES_LIEN_RELEASE` (`enablingTool: pay_off_lien`).

## Stage result

- **Exposed:** yes — canonical `sell_power_export` plus the `settle_power_export` alias; both registered and provider-visible.
- **Reachable:** yes with sufficient cash (staged 10 acres = 9,000,000 c fits the opening cash; full 40-acre solar needs a loan or much more cash).
- **Executed:** yes — source sync handlers and seed-1 probes reached `OK` and all refusal codes.
- **Effective:** **partial** — staged conversion sets whole-field `energyUse` (F18-03); revenue is properly weather-metered and once-keyed; decommission is booked and discharged (F18-01 resolved).
- **Observable/recoverable:** yes — `get_enterprise_status` / `get_power_status`, `settlementDueDay`, `enablingTool` on refusals.
- **Settled/durable:** yes — balanced once-keyed postings; second-year settlement works; `end_phase` at day 365 rolls to year 1 with the site intact.
- **Repeatable/economical:** no for a single 365-day season (solar first-year NAV ≈ −330,000 c/acre, payback 7.5 years); yes across multiple years.
- **Outcome:** structurally complete but **partial** because of F18-03.

