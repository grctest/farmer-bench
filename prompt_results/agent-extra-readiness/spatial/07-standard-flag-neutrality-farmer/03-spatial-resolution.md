# Stage 3 — Spatial resolution

Question: drive `resolveSpatialConfig` with an explicit override matching `SPATIAL_DEFAULTS`; is
the result identical to the implicit default?

## Verdict

**The resolver itself is neutral — but the resolved values are not applied downstream.**

## What works (source-verified)

- `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (lines 82–86) is
  `{ cellM: 1, zonesEnabled: true, gridEnabled: true } as const satisfies SpatialConfig`, and it
  is the same constant consumed by `resolveSpatialConfig` (lines 115–123: `override?.cellM ??
  SPATIAL_DEFAULTS.cellM`, etc.) — not a duplicated literal. It is also consumed by
  `src/farmbench/runner/results.ts:602` for provenance defaulting.
- With an explicit override equal to the defaults,
  `resolveSpatialConfig({ cellM: 1, zonesEnabled: true, gridEnabled: true })` returns
  structurally the same object as `resolveSpatialConfig()`: `{ cellM: 1, zonesEnabled: true,
  gridEnabled: true }`. The `??` chain is order-independent, so there is no "explicit" marker in
  the result. `cellM` is clamped to 1/5/10 with a `RangeError` otherwise (lines 116–118).
- Live caller chain: `resolveRunConfig` (`run-config.ts:206`) → `createRun`
  (`facade.ts#createRun`, lines 151–189) → `applyRunConfigToState` (`run-config.ts:405–468`,
  stamp at line 466) → `FarmState.runConfig`. The runner override path is
  `scripted.ts#ScriptedRunOptions.spatial:132` → `createRun({ spatial }):189`.
- `tests/unit/w1-run-config-detail.test.ts:19–34` pins the default and the `cellM: 10` clamp;
  `tests/unit/consequence-single-mode-determinism.test.ts:100–104` pins the default stamp.

## What is broken or missing

- **Resolution succeeds but application is dead.** `createRun` passes `config.spatial.cellM` into
  `buildStartingState` (`facade.ts:190–195`), yet
  `src/farmbench/engine/scenario.ts#buildStartingState` (lines 540–750) never reads
  `options.cellM` (grep: `options.cellM` has no use in the file). It builds `baseField` (lines
  707–729) with no `gridRef`, then calls
  `attachRealismZonesToField(baseField, openingZones, undefined, ...)` at lines 740–743 — an
  explicit `undefined` cell. `attachRealismZonesToField` (lines 414–436) forwards that to
  `buildGridRefForField`, whose `input.cellM ?? 1` default (line 513) fixes every opening field at
  **1 m regardless of the resolved override**. `StartingStateOptionsWithLegacySelectors.cellM`
  (line 500) is accepted but inert; the file comment at lines 493–497 even says the legacy
  selectors "no longer select anything", contradicting the facade comment at lines 148–150 that
  the starting state is "built with the resolved spatial parameters".
- No committed property test asserts `resolveSpatialConfig(explicitDefaults)` deep-equals
  `resolveSpatialConfig()` for all explicit-field combinations (the equality holds by the `??`
  chain only).

## Fix

- Make `buildStartingState` actually consume `options.cellM` and pass it to
  `attachRealismZonesToField` (replace the hardcoded `undefined` at `scenario.ts:740–743` with
  `options.cellM`), so the resolved `cellM` reaches `field.gridRef`. Align the two contradicting
  comments.
- Add the property test for explicit-default equality (`tests/unit/w1-run-config-detail.test.ts`).

## Evidence

**source-verified** — `run-config.ts#SPATIAL_DEFAULTS`/`#resolveSpatialConfig`,
`facade.ts#createRun:190–196`, `scenario.ts#buildStartingState`/`#attachRealismZonesToField`/
`#buildGridRefForField`, `results.ts:602`. No runtime probe was run.
