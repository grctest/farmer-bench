# Verification — Wind turbine site (`wind`)

## Method and labels

Source-only audit of current `src/` and the non-test `lat.md/` implementation map; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG / prior pack), **runtime-probed** (none), **historical** (prior audit text). Source arithmetic can establish a constant or code path, not a dispatcher success.

Persona parameters recorded: ruleset `standard`/current working tree, horizon 365 days plus a second year (not executed), opening scenario `one empty field converted to a metered wind site`, seed not probed.

## Claims verified against current source

| Claim | Current source | Label |
| --- | --- | --- |
| Catalog identity `wind`, 1,400,000/160,000 ¢/acre, 6 kW/PR 0.35, cap 20 | `diversified-enterprises.ts:77,88,99,255` | source-verified |
| Guarded conversion with capital + 10% decommission | `diversified-enterprises.ts#convertFieldToEnergy:559-708` | source-verified |
| Wind generation `capacityKw × PR × 8760 × windMultiplier`; solar helper not used | `diversified-enterprises.ts:797-800` | source-verified |
| Wind multiplier reference and curve `clamp(mean/6,0.4,1.6)` | `diversified-enterprises.ts#windResourceMultiplier:140-146`, `#windSeasonMeanMs:149-162` | source-verified |
| Regime wind multipliers 1.05/1.2/0.9/1.15 applied to daily windMs | `weather.ts:1565,1651-1663` | source-verified |
| Once-per-year settlement, 40% floor, 8¢/kWh, `ALREADY_SETTLED` | `diversified-enterprises.ts:103,105,754-896` | source-verified |
| `lastSettledWindMultiplier` persisted and bounded | `diversified-enterprises.ts:868`; `invariants-extra.ts:273-276` | source-verified |
| Export share, quote, once-only settlement, caller-proof tool | `diversified-enterprises.ts:280,816`; `power-system.ts:369,441,464`; `diversification.ts:243-358` | source-verified |
| Status disclosure; applied multiplier not published (WI-02) | `diversification.ts:527-563` | source-verified |
| Decommission discharge on divestiture | `diversification.ts#retire_enterprise:675-747` | source-verified |
| Tick/ledger/NAV/invariants | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:757,968,1484`; `invariants.ts:115` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13`; `lat.md/entity-readiness-implementation.md:27-35` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run, dispatcher probe, runtime success or terminal-state claim.
- Below/above-floor counterfactual and second-year repeat not executed; guarding code paths read only.
- Regime-ordered generation response not runtime-probed; WI-02 is source-derived.

## Scope guardrails

Solar, fields, storms, lenders and the grid were examined only where a wind energy action depends on them. The optional `extendedSystems.power.availabilityFactor` NAV bucket is treated as neutral (no producer). No file outside the eight assigned `prompt_results/entity-readiness/...` folders was modified.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/calibrated-weather.ts#WET_REGIME_PROBABILITY_MULTIPLIER`, `src/farmbench/engine/weather.ts#dailyWeather`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — WI-02 remains Medium; applied multiplier absent from status.
