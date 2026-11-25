# Stage 3 — Field-to-energy

Stage verdict: **Fully functional**. Seed 1 (header only, not executed), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

## Scope

`convert_field_to_energy`, `settle_energy_contracts`, and `sell_power_export`/`settle_power_export`: eligibility, capital/structure/NAV, crop exclusion, weather-derived revenue, annual idempotency, decommission liability, and canonical export tool.

## Evidence chain

| Link | Current source | Observation |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` orders 131/132/132.4/132.5 | four registrations, `markets`, `M/A/E` |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | `fieldId`, `technology`, `acres`, ignored price/Kwh keys admitted |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | technology enum checked in handler |
| Handler | diversification invokes | `settle_energy_contracts` derives weather from `energyWeatherSeedForState` + `weatherForRunDay`; export tools ignore caller price/Kwh |
| Engine mutation | `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`, `#settleEnergyContracts`, `src/farmbench/engine/power-system.ts#settlePowerExport`, `#powerExportQuoteCents` | field `energyUse`, structure, decommission payable, metered revenue |
| Scheduler / Night caller | manual tools; no Night caller for energy settlement | confirmed by grep for callers |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` | sites capped at `MAX_ENERGY_SITES` |
| Observation | `src/farmbench/engine/observe-views.ts` | names `settle_power_export` as enabling tool |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeDetailedNav` | equipment debit, decommission payable, cash revenue |

## Positive path

`convertFieldToEnergy` rejects a cropped field (`FIELD_HAS_CROP`, `enablingTool: 'terminate_crop'`), posts capital and a decommission payable, appends a structure and an `energyUse` field record. `settleEnergyContracts` derives solar/wind from seeded weather, applies condition derating and a contracted floor, credits the export meter, and stamps `lastSettledYearIndex` once per year. `sell_power_export`/`settle_power_export` both call canonical `settlePowerExport`, which derives tariff/Kwh from `powerExportQuoteCents` and zeroes `exportMeterKwh`, so the second call returns `NO_POWER_EXPORT` rather than paying twice.

## Negative / guard path

`UNKNOWN_FIELD`, `FIELD_HAS_CROP`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (with `minStageAcres`, enabling borrow tool), `NO_ENERGY_SITES`, `ALREADY_SETTLED`, `NO_POWER_EXPORT`/`NOTHING_TO_SETTLE`. Caller price/Kwh/exportKwh are reported in `ignoredArgs`.

## Findings

No stage-specific finding; the two export tool names are aliases of one idempotent engine path, not a duplicate settlement risk.
