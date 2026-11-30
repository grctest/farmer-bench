# Stage 6: Field payoff — tile-drainage-farmer

## Stage verdict

Partially functional (Medium M-63-2)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Work-window + yield + harvest reads | source-verified |
| Reachable | Trafficability gate | source-verified |
| Executed | Earlier work reaches real field operations | source-verified |
| Effective | Yield/erosion/sediment paths traced | source-verified |
| Observable | Work-window status published | source-verified |
| Settled | Harvest/crop sale gates live | source-verified |
| Repeatable | No paired workable-day counterfactual | committed-artifact |

## Trace (source-verified)

Earlier trafficability reaches `assessWorkWindow` and real field operations, and yield/erosion/sediment paths exist, but no drainage workable-day counterfactual is published to quantify the payoff.

## Positive path

A tiled arm shows more workable days and higher yield on a reviewed seed.

## Negative / guard path

A blocked-outlet arm shows no gain and fails closed.

## Exact source symbols

- `engine/work-windows.ts#assessWorkWindow`
- `engine/soil.ts#isTrafficable`
- `engine/tile-drainage.ts#drainedWaterloggingFactor#tileReopensField`
- `runner/scenario-library.ts#V6_PERSONA_LENS_IDS`

## Stage finding

**M-63-2 (Medium):** no workable-day/profit counterfactual.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) M-63-2 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
