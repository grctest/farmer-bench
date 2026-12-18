# Stage 6 — Helper wiring (which exported weather helpers have live callers?)

## Intent from the docs

- `lat.md/weather.md#Field weather` — live per-cell truth comes from
  `weather-field.ts#cellWeatherInputs` on the settlement path; `standardCellWeatherFor` is
  advisory only, with no production caller, exercised only by tests.
- The prompt: a published helper with no caller is a defect; verify the tick consumes
  `cellWeatherInputs` and record any remaining unwired helper.

## Live-caller census (source-verified, entire `src/`)

| Exported symbol | Live production callers | Verdict |
|---|---|---|
| `weather-field.ts#cellDelta` | `grid-tick.ts#updateDirtyChunks:1002` (called every dirty cell/tick via `applyGridTickToState`) | **Live** |
| `weather-field.ts#cellWeatherInputs` | `grid-tick.ts#updateDirtyChunks:1017` (4-arg call) | **Live** |
| `weather-field.ts#hailSwathForDay` | `grid-tick.ts#updateDirtyChunks:940`; also `weather-field.ts#standardCellWeatherFor:443` (advisory path) | **Live** |
| `weather-field.ts#cellGeometryFor` | `cellDelta:248`, `standardCellWeatherFor:404` | **Live** |
| `weather-field.ts#standardCellWeatherFor` | none in `src/farmbench/**` (only definition, the authority-map at `validity/authority-map.ts:112-117`, and its own doc comment) | **Advisory-only / unwired** |
| `weather.ts#driftDepositionFactor` | `crop-operations.ts:1049`, `bees.ts:250`, `crop-interventions.ts:294`, `observe-views.ts:830` | **Live** (priced spray seam) |
| `weather.ts#driftSetbackDistanceM` | `crop-operations.ts:1038`, `bees.ts:224`, `crop-interventions.ts:279`, `observe-views.ts:821` | **Live** |
| `weather.ts#hailSwathIntensity` | `agronomy.ts:1775`, `infrastructure-assets.ts:1386` | **Live** |
| `weather.ts#hailDamageForField` | `agronomy.ts:1791` | **Live** |

## What works

- `cellWeatherInputs` is genuinely on the settlement path, not a doc-only helper:
  `applyGridTickToState` → `runCellKernels` → `updateDirtyChunks` → `cellWeatherInputs` →
  `waterCellTick`/`thermalQuality`/`gddTick` → `runningDayQ` → `closeNightChunks` →
  `state.gridQuality`.
- The docs' negative claim about `standardCellWeatherFor` is accurate in this checkout: it has
  no production caller. `authority-map.ts:112-117` records it as "Advisory helper exercised only
  by tests; live per-cell truth comes from cellWeatherInputs on the settlement path." Recorded
  here as **L5 — unwired published helper** (the prompt asks that remaining unwired helpers be
  findings), but it is an honesty/documentation issue, not a broken live seam.

## What is broken or missing for an agent

- **M2 (cross-reference) — `cellWeatherInputs`'s `standard` override** (`weather-field.ts:321-338`)
  is a second, unused path inside a *live* helper. It returns standard precip/temp verbatim and
  discards `delta`. Unlike `standardCellWeatherFor`, this bypass sits in the called symbol, so a
  future caller can defeat the lens without changing the call site name.
- **Doc/source drift (L6):** `lat.md/spatial-internals.md#Cell kernels` states that
  `kernels.ts#sprayDepositCell` is "advisory-only — no live engine system calls it." In this
  checkout `grid-tick.ts#updateDirtyChunks:1146` calls it on every dirty cell every tick (both
  default and reserved-kernel paths), and its deposit/damage feed the physical quality channel
  (:1151-1158). The doc is stale; the helper is wired. This does not break gameplay but makes the
  published authority map inaccurate.
- The docs also warn (prompt §4) not to claim convective rain correlation creates field-local
  storms. Verified: `cellGeometryFor` uses `convectiveRainCorrelation` only to decay a precip
  factor by distance from a seeded convective cell (`weather-field.ts:115,120,264`); it does not
  spawn a local storm. No false claim is repeated here.

## How to fix

- M2: remove/rename the `standard` parameter as described in
  [03-live-tick-wiring.md](03-live-tick-wiring.md).
- L5: keep `standardCellWeatherFor` explicitly classified advisory (already done in
  `authority-map.ts`); either add a real tool/query caller or remove it from the public surface
  so it is not mistaken for live truth.
- L6: update `lat.md/spatial-internals.md#Cell kernels` to state that `sprayDepositCell` is
  invoked by `grid-tick.ts#updateDirtyChunks` and feeds the `physical` quality channel.

## Evidence

- Census obtained by `grep -n` across `src/farmbench` for each symbol; **source-verified**.
- Live-caller chain for `cellWeatherInputs`:
  `tools/registry.ts#TOOL_REGISTRY` (not a caller) — the caller chain is engine-side:
  `engine/tick.ts#runTick` → agronomy system → `grid-tick.ts#applyGridTickToState` →
  `updateDirtyChunks` → `cellWeatherInputs`.
- Advisory classification: `src/farmbench/validity/authority-map.ts:112-117`.
