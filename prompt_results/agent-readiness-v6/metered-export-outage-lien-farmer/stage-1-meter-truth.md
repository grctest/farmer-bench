# Stage 1 — Meter truth

## Scope

The export meter accrues only state-derived surplus kWh; caller price and quantity arguments are ignored at `sell_power_export` and its `settle_power_export` alias.

## Run parameters

Seed `mex104-lien-2026`, ruleset `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed (`source-verified` only).

## Gate outcomes

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `sell_power_export` (order 132.4) and `settle_power_export` (order 132.5) are the only entries in `diversificationToolEntries`; both `domain: 'markets'`, phase `M/A/E`, no `placeholder`, no duplicate/shadow name (`TOOL_BY_NAME` throws on duplicates). |
| Reachable | PASS (with a day-365 timing note) | No `available`/`prerequisite` filter in `availableToolsForState`; the meter is credited only by `settleEnergyContracts` → `creditPowerExportMeter`, and `settleEnergyContracts` refuses until `clock.day >= ENERGY_SETTLEMENT_DAYS` (365). A one-year season therefore reaches metered export only on day 365 (M/A/E) or the year-end Night pass. |
| Executed | PASS | `settlePowerExportTool` ignores `priceCents`, `tariffCentsPerKwh`, `exportKwh` (echoed as `ignoredArgs`); `assertSourceDerivedArgs` adds any rejected price keys. `settlePowerExport` reads only `extendedSystems.power.exportMeterKwh` and `catalogPowerPrices()`. |
| Effective | PASS | One balanced ledger entry: `cash` debit / `other_income` credit = `round(exportableKwh × 8)`; meter zeroed; `exportedKwh` and `exportCreditTotalCents` accumulate. |
| Observable | PASS | `get_power_status` (`exportQuote`), the observation `energyExport` slice (`enablingTool` = `sell_power_export`, or `get_power_status` during outage), and `get_enterprise_status.standalonePowerSurplus` (explicitly advisory). |
| Settled and durable | PASS | Ledger once key `power-export-settlement:<year>:<creditSequence>` plus the `lastExportSequence` guard; a replay returns `ALREADY_SETTLED` / `NOTHING_TO_SETTLE`; meter is zeroed in the same transition; NAV receivable reads the same quote. |
| Repeatable and economical | PASS (mechanism) / FAIL (single-season economics) | A fresh meter credit increments `exportCreditSequence`, so a second credit settles in the same year. A solar site costs 900,000c/ac against 120,000c/ac annual revenue (7.5-year payback); the conversion tool publishes `navDeltaCents` of −330,000c/ac. |

## Evidence matrix

| Claim | Public tool / schema | Registration & availability | Handler | Engine mutation | Night / scheduler caller | Persisted state | Observation / alert | Ledger / NAV | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| `sell_power_export` exposed, zero-arg | `sell_power_export`, no `inputSchema` (permissive); exported schema closed with only `dry_run` (`DRY_RUN_DOMAINS` includes `markets`) | `diversificationToolEntries` order 132.4, `domain: markets`, phase `M/A/E`; no `available` predicate | `settlePowerExportTool(state, args, false)` | — | — | — | `get_power_status`, `energyExport` slice | — | source-verified |
| `settle_power_export` alias shares one handler | `settle_power_export` order 132.5 | Same group, same phase; no shadow | `settlePowerExportTool(state, args, true)` (adds `aliasOf: sell_power_export`) | same as canonical | — | — | same as canonical | — | source-verified |
| Caller price/quantity ignored | permissive schema; handler echoes `priceCents`, `tariffCentsPerKwh`, `exportKwh` in `ignoredArgs` | — | `settlePowerExportTool` | `powerExportQuoteCents(state)`; caller args never read | — | — | `data.ignoredArgs` | — | source-verified |
| Meter accrues only from state energy | — | — | `settleEnergyContracts` handler (`regimeWeatherForDay`) | `settleEnergyContracts` → `exportKwh = round(kwhGenerated × ENERGY_GRID_EXPORT_SHARE)` → `creditPowerExportMeter` | `settleEnergyAtYearEndNight` (day 365 Night) | `extendedSystems.power.exportMeterKwh`, `exportCreditSequence` | `get_enterprise_status.energySiteStatus` | — | source-verified |
| Advisory standalone surplus has no posting caller | — | — | `get_enterprise_status.standalonePowerSurplus` | `creditStandalonePowerSurplus` has no caller in `src/` | — | — | `advisory: true`, `creditTool: 'sell_power_export'` | — | source-verified |
| One settlement pays once at the engine tariff | — | — | `settlePowerExport` | `postLedgerEntry(... onceKey)` | — | zero meter, `lastExportYearIndex/Day/Sequence` | `get_power_status.lastExportDay` | `cash` +`creditCents`, `other_income` −`creditCents` | source-verified |
| NAV carries the unsettled meter | — | — | — | — | — | `exportMeterKwh > 0` | `get_nav_breakdown` receivables | `powerExportQuoteCents(state).creditCents` added to `receivables` (par in forced) | source-verified |

## Stage findings

- MEX-10 (Low): permissive (schema-less) export tools are rejected under `FARMBENCH_STRICT_SCHEMAS=1` (`validateToolArgs` returns `VALIDATION_ERROR` for `toolSchemaStatus === 'permissive'`). Not a default-mode blocker.
- Timing note (not a defect): single-year revenue is reachable only on day 365 by design (`ENERGY_SETTLEMENT_DAYS = 365`).

## Outcome

**Fully functional** for meter truth on the default path; caller economics cannot influence the settlement.

