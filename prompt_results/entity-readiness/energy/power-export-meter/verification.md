# Verification — Power export meter

## Method and labels

Source-only audit of current `src/` and the non-test `lat.md/` implementation map; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG / prior pack), **runtime-probed** (none), **historical** (prior audit text). Source arithmetic can establish constants and code paths, not dispatcher success.

Persona parameters: ruleset `standard`, horizon 365 days plus a second year (not executed), opening scenario `surplus from an existing solar/wind site settles the export meter once`, seed not probed.

## Claims verified against current source

| Claim | Current source | Label |
| --- | --- | --- |
| No export-meter field conversion; technologies solar/wind only | `diversified-enterprises.ts#ENERGY_TECHNOLOGIES:77` | source-verified |
| Tariff 8¢ export / 8¢ buy; 50% export share | `power-system.ts:48,51`; `diversified-enterprises.ts:280` | source-verified |
| Meter crediting from site settlement | `diversified-enterprises.ts:816,838-883`; `power-system.ts#creditPowerExportMeter:369` | source-verified |
| Quote priced from state meter | `power-system.ts#powerExportQuoteCents:441-461` | source-verified |
| Once-only settlement, sequences, meter reset | `power-system.ts#settlePowerExport:464-580` | source-verified |
| Outage gate `GRID_DOWN`, lien gate | `power-system.ts:490-500`; `diversification.ts:75-88,259-271` | source-verified |
| No caller kWh/price at tool | `diversification.ts:254-258,318-322` | source-verified |
| Status disclosure complete (F-PE-02 resolved) | `operations.ts:1040-1044`; `observe-views.ts:787-798` | source-verified |
| Dual settlement name (F-PE-03) | `diversification.ts:243-358` | source-verified |
| Tick/ledger/NAV/invariants | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:757,968,1484`; `invariants.ts:115` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13`; `lat.md/entity-readiness-implementation.md:27-35` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run, dispatcher probe, runtime success or terminal-state claim.
- The below/above-floor quote counterfactual and second-year meter persistence are established by code paths only, not probed.
- The `extendedSystems.power.availabilityFactor` NAV bucket is treated as neutral (no producer) and not credited.

## Scope guardrails

Energy sites, storms and the grid were examined only where a metering action depends on them; field conversion and site generation appear only as the upstream source of metered kWh. No file outside the eight assigned `prompt_results/entity-readiness/...` folders was modified.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/power-system.ts#powerExportQuoteCents`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Fully functional** — F-PE-03 is a Low provider-surface alias note only.
