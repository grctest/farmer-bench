# 8 — Evidence and settlement

A seeded year does produce observable hash evidence, but the agent cannot obtain it through tools and the neutrality claim is only partly true.

- `[PROBE]` Four `endPhase` transitions on three otherwise identical seed-1 runs: implicit and explicit-default hashes remain equal (`76e98f0c…`) while explicit `cellM:1` drifts (`9723033f…`). This is runtime evidence, not an assertion from docs.
- `[SOURCE]` The divergence is a deterministic consequence of `facade.ts:101-105,158-163` + `run-config.ts:318-335`; it is not a timing artifact. No tool in `src/farmbench/tools/registry.ts` exposes `stateHash` before/after flag selection.
- `[SOURCE]` `bun test tests/unit/engine/grid-tick-wiring.test.ts` (17 pass, 8,246 expects) and `bun test tests/unit/parallel-rollup-cache.test.ts` (6 pass, 25 expects) cover realism tick/cache behavior, not standard-flag hash neutrality. No dedicated test asserts `cellM:1` standard neutrality.
- `[SOURCE]` `lat.md/design-decisions.md#Evidence over claims:51-57` requires executable evidence for publication claims; the "explicit standard is hash-identical" claim is only enforced for `cellM:10`.

**Works:** the canonical case is provably neutral across a multi-phase seeded probe. **Broken for an agent:** there is no preflight tool, no physics-vs-provenance digest, and no test pinning non-default standard `cellM` neutrality. **Fix:** add a `compare_standard_config` tool that creates two throwaway seeded runs and returns `{hashEqual, navEqual, systemOrderEqual, physicsHashEqual}`; add a regression test that forbids `cellM !== 10` under `standard` unless a grid is enabled; publish the result in the validity evidence bundle.
