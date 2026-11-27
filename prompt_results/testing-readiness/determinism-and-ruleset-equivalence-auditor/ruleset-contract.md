# Ruleset contract

`standard` is now hash-frozen for canonical default flags, and `realism_v1` stays a separate ruleset; no mixed comparison should be published.

- **S** `src/farmbench/engine/run-config.ts#resolveRunConfig` rejects non-`herd` `livestockDetail` for `standard` (runtime error message: "standard ruleset requires livestock.detail 'herd'; use realism_v1 for cohort or individual detail"), and `src/farmbench/engine/facade.ts#createRun` (`:98–116`) only stamps config provenance for non-default selections: `explicitSpatial` ignores `cellM:10`, and ` livestockDetail:'herd'` is non-explicit.
- **R** four `createRun({seed:'1'})` variants: default `09ca647bb41fbcf6`, explicit `standard` with `spatial:{cellM:10}, livestockDetail:'herd'` `09ca647bb41fbcf6` (identical), `realism_v1` + cohort `3d17057686e41028`, `realism_v1` + `cellM:1` `3d17057686e41028`. **STALE:** earlier H2 ("four hashes for explicit standard flags") no longer reproduces.
- **S** `README.md:11–14` and `lat.md/architecture.md#Rulesets and comparability` require `standard` bit-identity and forbid mixing rulesets on one leaderboard; `src/farmbench/engine/systems.ts#catalogSystemOptions` still wires extra catalog-driven systems for realism (equipment/climate/ecosystem/supplyShocks) while standard returns `{}` — a documented-scope question rather than a physics leak into `standard`.
- **S** `src/farmbench/validity/gates.ts` rejects mixed-ruleset evidence in fairness evaluation (source inspection of the V-gates).

Verdict: the core `standard` contract holds and is runtime-confirmed; publishing mixed-ruleset comparisons remains forbidden by policy.
