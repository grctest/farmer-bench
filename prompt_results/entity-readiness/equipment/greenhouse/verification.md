# Verification - Greenhouse

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `crops` (Greenhouse climate and IPM), `crop-operations` (Specialty post-harvest and protected cultivation), `weather`, `land-water`, `finance`, `marketing-channels`, `events-markets`, `scheduler`, `machinery-labor`, `tool-catalog`, `tool-domains`, `tool-plumbing`; plus `AGENTS.md`.
- Recorded context: seed `gh-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only; never used for current status. |

## Where verified

- Climate: `src/farmbench/engine/greenhouse-climate.ts` - constants 21-55, lookup 68, enable 108, disable 147, set 167, disease 215/234/265, energy 292, night 390, releases 498-608, service 610, alerts 665-723.
- Protected structures: `src/farmbench/engine/protected-cultivation.ts` 16-300; `src/farmbench/engine/agronomy.ts` 1680-1800.
- Tools: `src/farmbench/tools/registry/greenhouse.ts` 34-285; `src/farmbench/tools/registry/crop-animal-expansion.ts` 202-245; `src/farmbench/tools/registry/machinery-repair.ts` 646-657.
- Beneficials: `src/farmbench/engine/beneficials.ts` 133-221.
- Infrastructure: `src/farmbench/engine/infrastructure-assets.ts` 1320-1835; `src/farmbench/engine/events.ts` 1190-1230.
- Observation/scoring/invariants: `observe.ts` 3336; `scoring.ts` 454-490, 1320; `state/invariants.ts` 121; `tick.ts` 87; `ledger.ts` 147.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played greenhouse cycle (no run).
- Whether the dispatcher's action enum exposes every case (schema read only).

## Reproducing the arithmetic

- Nightly heat energy at setpoint 18 C, outside 5 C: factor `1 + min(1, 13/10) = 2`, cost `2,400 * 2 = 4,800c`.
- Disease factor at 88% RH: `1 + min(1, 10/20) = 1.5`; with two active releases `-0.3` -> `1.2`.
- Settlement factor adds `min(1, (18-5)/10) * min(1, degreeHours/600) * 0.25`.
- Protected greenhouse capital: `6,000,000c/acre`; sale nets `cost - 3% - 15,000c` while NAV carries `cost`.
