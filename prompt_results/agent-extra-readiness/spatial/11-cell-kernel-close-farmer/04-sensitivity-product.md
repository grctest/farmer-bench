# Stage 4 — Sensitivity product

`src/farmbench/engine/spatial/kernels.ts#closeDayCell:271-303` computes `q_day = Π clampQuality(Q_c) ** s_c` over six channels (`:280-301`), not an arithmetic blend. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

- `DEFAULT_SENSITIVITIES = {water:0.25, nutrient:0.2, thermal:0.2, pest:0.15, physical:0.1, management:0.1}` — sum `1`. `[SOURCE][RUNTIME]`
- All channels at `1` with unit weights → `qDay = 1`.
- `qDayRollup({EMPTY:[], Z1:[1,0.5]}, {EMPTY:1, Z1:1})` → `{byZone:{EMPTY:1, Z1:0.75}, field:0.875}` — empty zones are neutral.

## Contrast with the diagnostic

`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayForCell:1164-1190` also uses a geometric blend, but with equal `1/6` defaults and no production caller (stage 7). The live kernel uses the six non-uniform default sensitivities.

## Verdict

PASS — product contract and default sensitivities match `lat.md/spatial-internals.md#Cell kernels:11`.
