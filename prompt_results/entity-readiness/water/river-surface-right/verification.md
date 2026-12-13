# river_surface_right verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: seed 1, `realism_v1`, opening scenario, 120-acre pivot field, 365-day horizon, one-year river right, winterise by day 280. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- Catalog: `src/farmbench/catalog/data/water/water.json`; `src/farmbench/catalog/water.ts`.
- Engine: `water-rights.ts`, `water-operations.ts`, `soil.ts`, `tile-drainage.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `variable-irrigation.ts`, `sensor-irrigation.ts`, `community.ts`, `scoring.ts`, `yield.ts`, `state/water-state.ts`, `state/invariants.ts`, `ledger.ts`.
- Tools: `registry/water.ts`, `registry/water-operations.ts`, `registry/field-work.ts`, `registry/field-work-irrigation-gates.ts`, `registry/community.ts`, `registry/crop-animal-expansion.ts`, `registry/observability.ts`, `registry.ts`.
- Tests read as committed evidence (not run): water/irrigation suites under `tests/unit/`.

## Evidence classes

- **source-verified** for every stage claim; catalog facts are **committed-artifact**.
- **runtime-probed:** none.
- **historical:** prior WF-01/WF-02 and the prompt's caller-list notes.

## Prior items checked against current source

- WF-01 "caller-understated acres buying a full-field right": **resolved** - `acres` is validated and ignored; the right covers `field.acres` and the price uses `field.acres`.
- WF-02 setbacks: **resolved** - order-time gate warns, settlement applies the 0.7 efficacy.
- Prompt note "fieldWaterBudgetView and frostGuardActiveOn have no production callers": **refuted** (RS-04).
- Prompt note "yield.ts#waterStressFactor advisory": **confirmed**.

## Unverified claims / uncertainty

- Runtime behaviour of purchase, drought cutoff, irrigation settlement, burst and repair.
- Whether the 25%-cut settlement for surface rights (RS-01) is intentional; no source comment says so.
- Energy calibration looks physically low; recorded as RS-03.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.
