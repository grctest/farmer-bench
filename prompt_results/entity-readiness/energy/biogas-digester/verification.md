# Verification — Biogas digester

## Method and labels

Source-only audit of current `src/` and the non-test `lat.md/` implementation map; no `bun test`, full check chain, dispatcher probe or live provider. Labels: **source-verified** (direct reads), **committed-artifact** (dated CHANGELOG / prior pack), **runtime-probed** (none), **historical** (prior audit text). Source arithmetic proves constants and code paths, not dispatcher success.

Persona parameters recorded: ruleset `standard`, horizon 365 days plus a second year (not executed), opening scenario `100+ head herd builds one digester and settles one year`, seed not probed. Opening herd may be below 100 head, making `buy_livestock` the enabling tool.

## Claims verified against current source

| Claim | Current source | Label |
| --- | --- | --- |
| Head gate 100, capital 2,000,000¢, flat 1,000,000¢, flat flag | `diversified-enterprises.ts:258,283,284,296` | source-verified |
| Build guards (head/power/cash/single-build), capital posting, structure | `diversified-enterprises.ts#buildDigester:908-996` | source-verified |
| Flat once-per-year settlement + `ALREADY_SETTLED` | `diversified-enterprises.ts#settleBiogasRevenue:999-1089` | source-verified |
| Digestate lot 10 kg/head at 2¢/kg into inventory and soil | `diversified-enterprises.ts:1016-1017,1052-1074,1092-1200` | source-verified |
| NAV delta 200,000¢ | `diversified-enterprises.ts#digesterNavDeltaCents:899-905` | source-verified |
| Status fields + enabling tools | `diversification.ts#digesterStatus:565-601` | source-verified |
| Observation publishes true annual revenue (F-BG-01 resolved) | `observe-views.ts:787-798` | source-verified |
| No decommission liability on digester retirement (F-BG-02) | `diversification.ts:749-803`; `diversified-enterprises.ts:398-404` | source-verified |
| Tick/ledger/NAV/invariants | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:757,968,1484`; `invariants.ts:115` | source-verified |
| Prior remediation passes | `CHANGELOG.md:3-13`; `lat.md/entity-readiness-implementation.md:27-35` | committed-artifact |

## Not verified / explicitly not claimed

- No fixed-seed 365-day run, dispatcher probe, runtime success, payback or terminal-state claim.
- Year-one cash (−1,000,000¢ before operating costs) is source-derived arithmetic, not a probed outcome.
- Second-year persistence of settlement history is established by the year-stamp code path only.

## Scope guardrails

Energy sites, storms, lenders and the grid were examined only where a digester action depends on them (power precondition). The optional `extendedSystems.power.availabilityFactor` NAV bucket is treated as neutral. No file outside the eight assigned `prompt_results/entity-readiness/...` folders was modified.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_KW`, `src/farmbench/engine/power-system.ts#GENERATOR_REGISTRATION_FUEL_L`, `src/farmbench/engine/diversified-enterprises.ts#DIGESTATE_HANDLING_COST_CENTS_PER_KG`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Fully functional** — Only a Low decommission-liability scope note remains; no High or Critical finding is open.
