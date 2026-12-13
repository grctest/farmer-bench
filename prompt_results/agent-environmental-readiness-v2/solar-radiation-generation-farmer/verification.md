# Verification

What this audit checked, with which evidence class, and what it deliberately did not run.

## Method

- Read-only source inspection under `/workspace/farmer-bench` (`src/`, `lat.md/`, `docs/reference/`, `tests/`).
- No application run, no dispatcher probe, no test suite, no check chain and no model provider were used (batch rules). Fixed setup if runtime were used: seed 1, current single ruleset, standard opening, 365 days, public tool surface. Not executed - **not re-probed**.

## Evidence per finding

| Id | Class | Re-checked in current source |
|---|---|---|
| SR-01 | source-verified | yes - `diversified-enterprises.ts:855-886,981-1003`; tool `diversification.ts:261-296` |
| SR-02 | source-verified | yes - `diversified-enterprises.ts:379-382` |
| SR-03 | source-verified absence | yes - `lifecycle-drivers-environmental.ts:1006-1012,609-646`; no energy scenario/driver; baseline artifact |
| SR-04 | source-verified | yes - `diversified-enterprises.ts:85-94,282,908,913-928,969`; `power-system.ts:55-83` |
| SR-05 | source-verified | yes - `diversification.ts:270-273`; `diversified-enterprises.ts:825-838` |
| SR-06 | source-verified | yes - `diversified-enterprises.ts:384-398,791` vs postings `:713-765` |
| SR-07 | source-verified arithmetic | yes - `ENERGY_ECONOMICS` vs 365-day horizon |
| SR-08 | source-verified | yes - `diversified-enterprises.ts:687-706` vs `:855-906` |
| SR-09 | source-verified | yes - `diversification.ts:67-74`; `diversified-enterprises.ts:830-837`; `calibrated-weather.ts:43-49` |
| SR-10 | source-verified + committed artifact | yes - `diversified-enterprises.ts:85-103` |
| SR-11 | source-verified | yes - `diversified-enterprises.ts:981-1003` vs `diversification.ts:478-507` |

## Checks that pass

- `solarMj` is generated per day with seasonal and cloud variation and validated (`src/farmbench/engine/weather.ts:414-423,527`).
- Forecast confidence bands exist for solar (`src/farmbench/engine/weather.ts:620-681`).
- Solar is anchored to the Ames station normals and the generator is normalized to the anchor (`src/farmbench/engine/calibrated-weather.ts:18-48`, `src/farmbench/engine/weather.ts:356,365-371`).
- Conversion is a real mutation with once-keyed postings, structure, decommission payable and field lock-out (`src/farmbench/engine/diversified-enterprises.ts:638-797`; agronomy skip `src/farmbench/engine/agronomy.ts:1296-1306`).
- Settlement meters kWh from capacity, PR, solar total and condition, posts once-keyed cash, and splits the export share to the export meter (`src/farmbench/engine/diversified-enterprises.ts:893-1025`; `src/farmbench/engine/power-system.ts:600-660`).
- Settlement weather is the same regime-aware series as observation (`src/farmbench/tools/registry/diversification.ts:61-75` -> `src/farmbench/engine/weather.ts:1974-1986,2035-2066`).

## Not verified

- Any actual 365-day solar/energy run (none exists - SR-03).
- The realised annual kWh and revenue on a seed (arithmetic in [5-settlement.md](5-settlement.md) is from constants, not a run).
- The p10/p90 forecast coverage at runtime.
- Dashboard rendering of energy status.

## How to re-verify after fixes

1. Create a session on seed 1, convert a field with `convert_field_to_energy technology=solar fieldId=...`, call `settle_energy_contracts` on day 100 (expect a not-due rejection) and on day 365 (expect one posting per site-year), then `get_enterprise_status` and reconcile `lastSettledKwhGenerated` with the published solar total.
2. Compare `energyPaybackYears` before and after a structure-condition change; it must move.
3. Run a two-year driver and compare a high-solar seed with a low-solar seed; energy revenue must track the solar totals above the floor.
