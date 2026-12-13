# water_right_acquisition verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: seed 1, `realism_v1`, opening scenario, 40/120-acre field, 365-day horizon, one-year right, renewal before expiry. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- Catalog: `src/farmbench/catalog/data/water/water.json`; `src/farmbench/catalog/water.ts`.
- Engine: `water-rights.ts`, `water-operations.ts`, `soil.ts`, `tile-drainage.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `variable-irrigation.ts`, `sensor-irrigation.ts`, `community.ts`, `scoring.ts`, `yield.ts`, `state/water-state.ts`, `state/invariants.ts`, `ledger.ts`.
- Tools: `registry/water.ts`, `registry/water-operations.ts`, `registry/field-work.ts`, `registry/field-work-irrigation-gates.ts`, `registry/community.ts`, `registry/crop-animal-expansion.ts`, `registry/observability.ts`, `registry.ts`.
- Tests read as committed evidence (not run): water/irrigation suites under `tests/unit/`.

## Evidence classes

- **source-verified** for every stage claim; catalog facts are **committed-artifact**.
- **runtime-probed:** none.
- **historical:** prior WF-01/WF-02, RESOLVED-5/6 and the prompt's caller-list notes.

## Prior items checked against current source

- WF-01 "caller-understated acres buying a full-field right": **resolved** - `acres` is validated and ignored; the right and price use `field.acres`.
- WF-02 setbacks: **resolved** - the order gate warns and settlement applies the 0.7 efficacy.
- RESOLVED-5/6 capacity clamp and caller tariff overrides: **confirmed** - `IRRIGATION_CAPACITY_CLAMPED` notice and `ignoredArgs`.
- Prompt note "fieldWaterBudgetView and frostGuardActiveOn have no production callers": **refuted** (WRA-05).

## Unverified claims / uncertainty

- Runtime behaviour of purchase, re-purchase, expiry, irrigation settlement and burst recovery.
- Whether mid-year re-purchase is meant as a renewal mechanism; no source comment says so.
- Energy calibration looks physically low.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.
