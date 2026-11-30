# Stage 1 — Identity and economics — Solar array

Gate classification: **Fully functional**.

## Claim under audit

Verify `solar` is a bounded, catalog-backed field-converted site with state-derived readouts.

## End-to-end trace (source-verified; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status`, `get_power_status`; `convert_field_to_energy` schema hand-written with `technology` enum from `ENERGY_TECHNOLOGIES` |
| Registration + availability predicate | one entry each in `diversification.ts`; `get_enterprise_status` domain markets/ops, provider-visible |
| Handler | `diversification.ts#get_enterprise_status` (:497-615) builds `energyEconomics`, `energySiteStatus`, `energyWeather` |
| Engine mutation | none (read-only status) |
| Scheduler / Night caller | not applicable |
| Persisted state + invariants | `MAX_ENERGY_SITES = 20` bounds the record set in `invariants-extra.ts:238` |
| Observation / alert | `energySiteStatus`, `energyWeather.solarMjToday`, `enablingTool` disclosed |
| Ledger / NAV settlement | economics constants feed `energyPaybackYears`/`energyNavDeltaCentsPerAcre` (:517-525) |
| Exact source symbols | `diversified-enterprises.ts:77,87,92-100,255,264,266`; `diversification.ts:517-563` |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | `solar` in technology union | `diversified-enterprises.ts:77` | source-verified | PASS |
| 2 | 900,000¢/acre capital, 120,000¢/acre revenue | `diversified-enterprises.ts:87` | source-verified | PASS |
| 3 | 12 kW/acre, PR 0.8 | `diversified-enterprises.ts:98` | source-verified | PASS |
| 4 | `MAX_ENERGY_SITES = 20` | `diversified-enterprises.ts:255`; `invariants-extra.ts:238` | source-verified | PASS |
| 5 | status exposes state-derived values | `diversification.ts:517-563` | source-verified | PASS |

## Gate assessment

Exposed PASS · Reachable PASS · Executed PASS (read-only) · Effective PASS · Observable PASS · Settled PASS · Repeatable PASS (no runtime probe).

## Findings pinned to this stage

None. Entity-level findings are in `findings-and-fixes.md`.

## Stage verdict

` solar` identity, economics and caps are live and observable. Evidence class: **source-verified**; no dispatcher probe.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. SO-02/SO-03 are Low documentation/symbol-path drift only. Post-remediation context: SO-01 — `retire_enterprise` target:energy releases the payable once and clears `energyUse`. Current authoritative symbols: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
