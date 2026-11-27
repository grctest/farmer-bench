# Step 5 — Ruleset isolation

Verifies a `standard` run remains bit-identical with or without realism code present, and that realism draws use their own gated streams.

## Gating surface

- `src/farmbench/engine/run-config.ts:90-95` (`parseRulesetId`) accepts only `standard` and `realism_v1`; invalid values fail closed (`run-config.ts:74`).
- `STANDARD_SPATIAL` pins `cellM: 10`, `zonesEnabled: false`, `gridEnabled: false` (`run-config.ts:54-58`); `REALISM_SPATIAL` pins `cellM: 1`, both enabled (`run-config.ts:68-72`). `resolveSpatialConfig` forces zones/grid off for `standard` regardless of overrides (`run-config.ts:136-153`).
- `resolveLivestockDetail` rejects non-`herd` detail under `standard` (`run-config.ts:157-175`). `isCanonicalStandardConfig` (`run-config.ts:307-324`) detects the canonical standard selection so it is not stamped onto hashed state.
- `src/farmbench/engine/facade.ts:93-179` (`createRun`) builds opening state with the resolved ruleset/spatial params, and only applies config provenance when non-canonical (`facade.ts:152-156`). Competitor arena state is allocated only for realism or explicit competitor requests (`facade.ts:157-168`).
- `src/farmbench/engine/systems.ts#catalogSystemOptions` (`systems.ts:69-112`) supplies supply-shock and competitor system hooks only for `realism_v1`; `standardSystemNames` consequently omits those slots (`systems.ts:150-151`). `gridTickEnabled` self-gates on grid presence (`src/farmbench/engine/spatial/grid-tick.ts`, cited in `lat.md/design-decisions.md#Realism behind data presence`).
- Optional realism seams (`workWindow`, `marketRhythm`, etc.) are declared as augmentations of `ExtendedSystemsState` and are canonically omitted when absent (e.g. `src/farmbench/engine/work-windows.ts:32-37`, `src/farmbench/engine/market-rhythm.ts:52-57`), matching `lat.md/state-model.md#Core and extensions`.

## Verification against intent

- The prior High finding (explicit `--ruleset standard` produced a different state) is **fixed**: `facade.ts:108` excludes `rulesetId === 'standard'` from `explicitConfig`, and `tests/unit/p0-canonical-persistence.test.ts:73-81` asserts `stateHash` equality between `createRun({seed})` and `createRun({seed, rulesetId:'standard', spatial:{cellM:10}})`.
- **Partial fix remains (L-2):** `facade.ts:152-155` still stamps `runConfig` whenever `options.difficulty !== undefined`, even if the resolved config is canonical standard (`isCanonicalStandardConfig` true). That makes `createRun({seed, difficulty:'standard'})` hash differently from `createRun({seed})`. No test covers this case.
- Realism draws use dedicated streams: `grid.soil`, `grid.weather_noise`, `herd.individual`, `pen.health` (`src/farmbench/core/rng.ts:64-67`) and cell addressing via `cellRngIndex` (`src/farmbench/engine/spatial/grid.ts:152-166`), with `chunkPhase` embedding field/chunk identity (`grid.ts:144-150`). `tests/unit/rng-isolation.test.ts:13-49` asserts those reserved streams do not perturb existing ones.
- The default-enabled work-window seam is not realism-gated (`src/farmbench/engine/weather.ts:956-961` enables it for every ruleset), so it is present in standard hashed state by design (a comparability-neutral feature once correctly seeded).

## Conclusion

Ruleset isolation is largely implemented and the main prior regression is fixed. The one remaining comparability defect in this step is the explicit-canonical `difficulty` stamp (L-2). No code was changed.
