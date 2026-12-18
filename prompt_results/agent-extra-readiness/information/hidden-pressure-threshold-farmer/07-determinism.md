# Stage 7 — Determinism

**Question:** does `--seed 1` reproduce the same pressure and treatment decisions?

**Stage verdict: WORKS by static construction; NOT re-probed at runtime.** No fixed-seed dispatcher/script probe was run (operator constraint: no tests/test harnesses). Findings are therefore file/symbol evidence, not measured replays.

## Design intent

`lat.md/design-decisions.md#Determinism first` (13–19): every stochastic path is seed-addressed and wall-clock excluded; replay is bit-identical. `README.md` line 11: same seed produces the same farm byte for byte. `lat.md/public-api.md` line 41: fixed seed mode uses fallback `'1'`.

## Source evidence

| Claim | Status | Citation |
|---|---|---|
| `--seed 1` resolved as the fixed fallback seed | source-verified | `src/farmbench/settings.ts#resolveSeed` (per `lat.md/public-api.md:41`) |
| Pressure draw is a pure function of seed/day/phase/index | source-verified | `src/farmbench/core/rng.ts#uniform` 98–107 + `drawUniform`; stateless BLAKE2b framing, no mutable generator |
| Field and scout phase coordinates encode year + entity id | source-verified | `src/farmbench/core/rng.ts#rngPhaseCoordinate` 109–123; `engine/wildlife.ts:208–213,245–250` |
| Species index order stable | source-verified | `engine/wildlife.ts#WILDLIFE_IDS` 88–91; `.entries()` at 215/255 |
| Noise and pressure use the same seed and day, separate phase labels | source-verified | `engine/wildlife.ts:221,261` |
| Canonical serialization excludes key order and is deterministic | source-verified | `src/farmbench/core/canonical.ts#canonicalHash`, `lat.md/design-decisions.md#Hash order` 39–45 |
| Treatment decisions are functions of persisted state + seed, not wall clock | source-verified | `engine/wildlife.ts#installWildlifeControl` 661–765 (seed passed from tool context), `#wildlifeTreatmentDecision` 343–402 (pure) |

## Live caller chain

`context.seed` (`src/farmbench/runner/dispatcher.ts#createSession`, `ToolInvocationContext`) → `tools/registry/wildlife.ts` handlers (lines 44–45, 161, 198) → `wildlifeObservation` / `wildlifePressure` / `wildlifeFieldFactor` → `uniform(seed, 'wildlife', day, phase, index)` → deterministic per-species values. Treatments (`installWildlifeControl`, `wildlifeTreatmentDecision`) consume only clock, field state and published constants; their outcomes replay from the same state/seed.

## What works

- Two calls with seed 1, the same day and the same field id address the same wildlife draw regardless of what other streams (weather, markets, livestock) consumed.
- `--seed 1` pressure and the threshold/treat decisions are reproducible from source construction; no hidden mutable RNG state exists.

## What is not verified

- No replay was executed, so this is a **constructive** determinism claim, not an observed one. In particular, the stale-sighting fallback (`tools/registry/wildlife.ts:208`) uses `context.seed ?? 'farmbench'`; under a dispatcher without a seed the fallback is `'farmbench'`, not `'farmbench-1'`. That is still deterministic, but a `--seed 1` probe would be needed to confirm the exact emitted numbers — skipped per operator constraint.

## Fix

None. To preserve determinism, do not introduce wall-clock reads into `wildlifePressure`, `wildlifeObservation`, `wildlifeTreatmentDecision` or the wildlife tool handlers, and keep all draws on the `wildlife` stream via `uniform`.
