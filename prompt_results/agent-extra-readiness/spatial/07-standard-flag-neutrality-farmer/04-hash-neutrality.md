# 4 — Hash neutrality

Canonical explicit standard flags are hash-identical; a non-default `cellM` is not.

- `[PROBE]` `createRun({seed:'1'})` → `stateHash 09ca647bb41fbcf671229a7354e047f840e884fe3b3b52cbc787a3c84e720f26`. With `{rulesetId:'standard', spatial:{...STANDARD_SPATIAL}}` → the same `09ca647b…` (`implicitEqExplicit:true`). With `{rulesetId:'standard', spatial:{cellM:1,zonesEnabled:true,gridEnabled:true}}` → `b43dbf822cbb2fafe564a415fdfe6fb53b7a05e2452a908934a3b2d75b317e6c` (`implicitEqCell1:false`).
- `[PROBE]` After four `endPhase` calls: implicit and explicit-default both `76e98f0c7d9482715a2a53dd083de31a8412cc2cfe6ab90f070d3a9a25203e9d`; explicit `cellM:1` → `9723033f23404a59ba6cdc6ca8112c17c837ce231394e12294cced04fc4363d0`. The drift persists through the season.
- `[SOURCE]` Mechanism: `facade.ts:101-105` marks `cellM !== 10` as explicit; `facade.ts:158-163` stamps `runConfig` because `isCanonicalStandardConfig` is false (`run-config.ts:318-335`); `facade.ts#stateHash:397-398` uses the uncached `canonicalHashCached`, so the stamped config reaches the digest.
- `[SOURCE]` `lat.md/architecture.md#Rulesets and comparability:29` and `lat.md/design-decisions.md#Realism behind data presence:47-49` promise explicit standard stays bit-identical; the `cellM:1` case contradicts that promise as written.

**Works:** the documented canonical case (`cellM:10`, zones/grid off) is exactly bit-identical. **Broken for an agent:** a legal explicit flag can silently fork the hash class without changing any physics (stage 7). **Fix:** normalize `resolveSpatialConfig('standard', …)` to `cellM:10` when zones/grid are off, or make `isCanonicalStandardConfig` ignore `cellM` under standard and record `cellM` only when a grid actually exists.
