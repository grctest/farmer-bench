# irrigation_window_and_energy verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: seed 1, `realism_v1`, opening scenario, one field, 365-day horizon, stage-weighted irrigation passes. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- Catalog: `src/farmbench/catalog/data/water/water.json`; `src/farmbench/catalog/water.ts`.
- Engine: `water-rights.ts`, `water-operations.ts`, `soil.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `variable-irrigation.ts`, `sensor-irrigation.ts`, `weather.ts`, `yield.ts`, `tile-drainage.ts`, `scoring.ts`, `ledger.ts`, `state/water-state.ts`, `state/invariants.ts`.
- Tools: `registry/water.ts`, `registry/water-operations.ts`, `registry/field-work.ts`, `registry/field-work-irrigation-gates.ts`, `registry/crop-animal-expansion.ts`, `registry/observability.ts`, `w3-read-tools.ts`, `registry.ts`.
- Tests read as committed evidence (not run): water/irrigation suites under `tests/unit/`.

## Evidence classes

- **source-verified** for every stage claim; catalog facts are **committed-artifact**.
- **runtime-probed:** none.
- **historical:** the prompt's caller-list notes and RESOLVED-5/6.

## Prior items checked against current source

- RESOLVED-5/6: **confirmed** - capacity clamp notice and ignored caller tariff overrides.
- WF-02 setbacks: **confirmed** - order warning plus settlement efficacy.
- Prompt note "fieldWaterBudgetView and frostGuardActiveOn have no production callers": **refuted** (IEW-03).
- `cropCoefficient`/`CROP_COEFFICIENT_STAGE_BANDS`: **live** in agronomy ET (1891).

## Unverified claims / uncertainty

- Runtime behaviour of scheduling, settlement and the bill.
- Whether the surface-cut mismatch is intentional.
- Energy magnitudes look physically low.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.
