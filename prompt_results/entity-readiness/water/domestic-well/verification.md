# domestic_well verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: seed 1, `realism_v1`, opening scenario, 40-acre home field, 365-day horizon, one-year domestic_well right, winterise by day 280. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- Catalog: `src/farmbench/catalog/data/water/water.json`; `src/farmbench/catalog/water.ts`.
- Engine: `water-rights.ts`, `water-operations.ts`, `soil.ts`, `tile-drainage.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `variable-irrigation.ts`, `sensor-irrigation.ts`, `community.ts`, `scoring.ts`, `yield.ts`, `state/water-state.ts`, `state/invariants.ts`, `ledger.ts`.
- Tools: `registry/water.ts`, `registry/water-operations.ts`, `registry/field-work.ts`, `registry/field-work-irrigation-gates.ts`, `registry/community.ts`, `registry/crop-animal-expansion.ts`, `registry/observability.ts`, `registry/finance.ts`, `registry.ts`.
- Tests read as committed evidence (not run): `tests/unit/engine/water-rights.test.ts` (where present), `tests/unit/water*.test.ts`.

## Evidence classes

- **source-verified** for every stage claim; catalog facts are **committed-artifact**.
- **runtime-probed:** none.
- **historical:** prior WF-01/WF-02 and the prompt's caller-list notes.

## Prior items checked against current source

- WF-01 "caller-understated acres buying a full-field right": **resolved** - `acres` is validated and then ignored; the right covers `field.acres` and the price uses `field.acres` (`registry/water.ts:337-370`; `water-rights.ts:245-253`).
- WF-02 setbacks: **resolved at order time and settlement** - `fieldWaterSetbackCheck` is called by `field-work-irrigation-gates.ts` and its 0.7 efficacy is applied in `applyIrrigateCompletion`.
- Prompt note "fieldWaterBudgetView and frostGuardActiveOn have no production callers": **refuted** (DW-03).
- Prompt note "yield.ts#waterStressFactor advisory": **confirmed**.

## Unverified claims / uncertainty

- Runtime behaviour of right purchase, drought cut, irrigation settlement, burst and repair.
- Whether the implicit farmstead well (DW-01) is intended as a legacy convenience; source comments call it the legacy farmstead well but do not address the 3,000 LPM magnitude.
- Energy calibration (1.8 kWh/ML) looks physically low; recorded as an economic caveat.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.
