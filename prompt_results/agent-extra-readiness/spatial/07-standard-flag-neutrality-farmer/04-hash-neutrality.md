# Stage 4 — Hash neutrality

The central contract fails: on every flagged path `createRun` writes provenance into scored state, so an explicit `standard` selection yields a different `stateHash` from the implicit default even when NAV, systems and physics are identical.

## Where the drift is written

- `createRun` computes `explicitConfig` (`src/farmbench/engine/facade.ts:92-100`) from the *presence* of any of `runConfig`, difficulty, observability, perturbation, `rulesetId`, `spatial`, `livestockDetail`, or non-empty `profileIds`. Only when true does it resolve a config and call `applyRunConfigToState` (`:105-141`).
- `applyRunConfigToState` ends with `runConfig: config` (`src/farmbench/engine/run-config.ts:350-357`, line 356). For standard runs this field is provenance-only — the capital and parcel adjustments at `:295-349` are identity operations when difficulty is `standard`.
- A second explicit-only write is at `facade.ts:142-153`: if `catalog.competitors` exists, an explicit run seeds `competitors: createCompetitorArenaState(...)` while an implicit run does not. This is arena bookkeeping, not standard physics, yet it is inside the hashed state.
- `stateHash` is `canonicalHashCached(state)` (`facade.ts:326-330`), so both added keys hash.

## `--seed 1` attribution probe

| State | Hash |
|---|---|
| implicit opening | `a103cd896d9459bcb67780936c0fec45a184653d6e3ff3b7cf8cc7361586d3f3` |
| explicit standard opening | `b1305710d1d038a48167bed5934de0847920f21ae15e9771abf56170096fb158` |
| explicit minus `runConfig` **and** `competitors` | `a103cd89…` (exactly the implicit hash) |
| implicit plus resolved `runConfig` | `5d25616579ff492290ace7da2e78454d685d408d40997ec967debb812a7bedad` |
| explicit minus `competitors` only | `5d256165…` (same as implicit plus `runConfig`) |

Both writes are independent, sufficient causes. Neither changes opening NAV (`26586000` in all three arms).

## 365-day confirmation

- `bun run farmbench run --seed 1` → `finalHash 718082a3…`, NAV `21175513`.
- `bun run farmbench run --seed 1 --ruleset standard [--cellM 10 --livestock-detail herd]` → `finalHash 1d73c3fa…`, NAV `21175513`.
- The persona probe reproduced both through `createRun → createSession → invokeTool('end_phase'/'end_day') ×1460 → snapshot`; `hashEqual: false`, `navEqual: true`.

## What works / what is broken

- Works: the resolved config is identical in both arms (`resolveRunConfig` deep-equal), so nothing in *rules semantics* differs; the drift is purely state-shape.
- Broken: `lat.md/architecture.md#Rulesets and comparability` ("legacy-identical hashes") and `lat.md/design-decisions.md#Realism behind data presence` ("standard hashes stay legacy-identical") do not hold when flags are stated. `lat.md/testing-readiness.md#Stress horizons and comparability` already records the symptom, but no fix or executable guard exists.
- **Fix:** keep provenance out of scored state. Move `runConfig` and the competitor arena onto `FarmRun` (e.g. `run.provenance`) and exclude them from `stateHash`, or, for `rulesetId === 'standard'`, omit `runConfig` from the state entirely and treat default config as implicit. Then add a `--seed 1` golden/metamorphic check asserting `stateHash(implicit) === stateHash(explicit STANDARD_SPATIAL)` at opening and after 1460 ticks.
