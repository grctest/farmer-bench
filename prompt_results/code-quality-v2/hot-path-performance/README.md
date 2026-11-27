# Hot-path performance — audit index

Analysis-only profiling of tick, rollup, observation, and canonical-hash hot paths. No code was changed; proposed optimizations live in `findings-and-fixes.md`.

## Evidence basis

- **Source-verified**: direct reads of `tick.ts`, `facade.ts`, `core/rng.ts`, `core/canonical.ts`, `spatial/parallel/{lod,rollup-cache,pool}.ts`, `engine/observe.ts`, `tools/registry/observe.ts`, `dispatcher.ts`, and the cited `lat.md` sections.
- **Runtime-probed**: `bun run bench:tick`, `bun run check` and individual gates, `bun run api:check`, `bun run reference:check`, plus read-only `bun -e` probes of hash/session behavior. Fixed seed `1`; no live provider.

## Documents

| File | Section 3 step |
|---|---|
| [step-1-profile.md](step-1-profile.md) | Profile | 
| [step-2-hypotheses.md](step-2-hypotheses.md) | Hypotheses |
| [step-3-proposed-optimizations.md](step-3-proposed-optimizations.md) | Conservative optimizations |
| [step-4-equivalence-proof.md](step-4-equivalence-proof.md) | Hash / golden equivalence plan and baseline hashes |
| [step-5-resource-bounds.md](step-5-resource-bounds.md) | LOD and memory caps |
| [step-6-validation.md](step-6-validation.md) | Validation outputs |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings |

## Verdict

**Measured, not optimized.** The benchmark is within its stated budgets, but three cheap wins are deferred by real correctness preconditions: `canonicalHashCached` is a no-op wrapper, `get_observation` bypasses the bounded observation cache, and `createSession` mutates state in place — making the existing identity-keyed serialization cache unsafe to turn on until immutability is enforced. Rollup cache entry maps and the WeakRef registry are unbounded. No "after" numbers exist because this pass did not change code; step 4 records a concrete bit-identity protocol to run when implementation happens.
