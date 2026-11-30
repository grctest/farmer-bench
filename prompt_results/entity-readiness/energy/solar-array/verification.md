# Verification — Solar array (`solar`)

## Method and labels

Source-only audit of current `src/` and the non-test `lat.md/` implementation map; no `bun test`, full check chain, fixed-seed dispatcher probe or live provider. Labels: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG / prior pack), **runtime-probed** (none), **historical** (prior audit text). Source-derived arithmetic can prove an impossibility or a constant, not a dispatcher success.

Persona parameters recorded: ruleset `standard`/current working tree, horizon 365 days plus a second year for settlement persistence (not executed), opening scenario `one empty field converted to a metered solar site`, seed not probed.

## Claims verified against current source

| Claim | Current source | Label |
| --- | --- | --- |
| Catalog identity `solar`, 900,000/120,000 ¢/acre, 12 kW/PR 0.8, cap 20 | `diversified-enterprises.ts#ENERGY_TECHNOLOGIES:77`, `#ENERGY_ECONOMICS:87`, `#ENERGY_METER_PROFILES:98`, `#MAX_ENERGY_SITES:255` | source-verified |
| Conversion guards, capital + 10% decommission, structure + `energyUse` seam | `diversified-enterprises.ts#convertFieldToEnergy:559-708` | source-verified |
| Generation physics `capacityKw × PR × solarMj / 3.6`, integer kWh, condition factor | `diversified-enterprises.ts#energyKwhForDay:108-117`, `#energyCapacityFactor:120-123`, settlement :796-801 | source-verified |
| Weather signal: `AMES_ANCHOR` 15.3, clear-sky curve, regime solar multipliers, `solarMjToday` | `calibrated-weather.ts:18,28`; `weather.ts:302,1651-1663`; `observe-views.ts:1620` | source-verified |
| 40% floor, 8¢/kWh, once-per-year `ALREADY_SETTLED`, no caller kWh at tool | `diversified-enterprises.ts:103,105,754-896`; `diversification.ts:203-241` | source-verified |
| 50% export share, meter credit, quote, once-only settlement, caller args ignored | `diversified-enterprises.ts:280,816,838-883`; `power-system.ts:369,441,464`; `diversification.ts:243-358` | source-verified |
| NAV, decommission liability, resale basis; decommission discharge on divestiture | `scoring.ts#structureWriteDownCents:285`; `diversification.ts#retire_enterprise:675-747` | source-verified |
| Observation discloses condition, capacity, floor, share, due day, enabling tools | `diversification.ts:527-563`; `observe-views.ts:787-798` | source-verified |
| Invariants bound site count, liability, settled weather/multiplier | `invariants-extra.ts:238,261,273-276` | source-verified |
| Prior remediation passes / audit map | `CHANGELOG.md:3-13`; `lat.md/entity-readiness-implementation.md:27-35` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run, no dispatcher probe, no runtime success, payback or terminal-state claim.
- Economics are source-derived constants only; one seed or generic reference profit does not establish this entity's profitability.
- The below-floor / above-floor settlement counterfactual and the second-year repeat were **not** executed; only the guarding code paths were read.

## Scope guardrails

Wind, fields, storms, lenders and the grid were examined only where a solar energy action depends on them. The optional `extendedSystems.power.availabilityFactor` NAV bucket is treated as neutral (no producer) and not credited. No file outside the eight assigned `prompt_results/entity-readiness/...` folders was modified.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/weather.ts#dailyWeather`, `src/farmbench/engine/weather.ts#CROP_COEFFICIENT_STAGE_BANDS`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Fully functional** — SO-02/SO-03 are Low documentation/symbol-path drift only.
