# Stage 7 - Comparability

Do two `--seed 1` years produce identical tick/phase traces under the ruleset?

## What works (by source inspection - trace equality not re-probed)

- One ruleset: `resolveRunConfig` always returns `rulesetId: 'realism_v1'` (`src/farmbench/engine/run-config.ts:210-241`), and `catalogSystemOptions` ignores the ruleset id when assembling systems (`src/farmbench/engine/systems.ts:75-118`; see `lat.md/architecture.md#Rulesets and comparability`).
- One system set, exactly: `runTick` asserts the exact expected set and canonical order (`src/farmbench/engine/tick.ts:87-163`), and the session forwards its frozen `expectedSystems` on every tick (`src/farmbench/runner/phase-advance.ts:116`).
- One seeded RNG: `uniform` is stateless - seed, stream, day, phase, index fully determine a draw (`src/farmbench/core/rng.ts#uniform`; `lat.md/simulation.md#Determinism`), and systems receive the run seed through the tick context (`src/farmbench/engine/tick.ts:56-60`, `src/farmbench/runner/dispatcher.ts:344`).
- No wall clock or unseeded randomness in the state-transition path: a repo scan finds `Math.random`/`Date.now`/`new Date(` only in logging, persistence metadata, provider telemetry and preflight timestamps - never in engine tick state. `randomUUID()` appears only in the session `telemetryId` (`src/farmbench/runner/dispatcher.ts:435`), which is not farm state.
- State identity is canonical: `canonicalHash` sorts keys by UTF-16 code units and rejects non-finite/unsafe values (`src/farmbench/core/canonical.ts#canonicalHash`), so equal farm state hashes equal across processes.
- So a fixed seed should reproduce the same phase trace; the clock itself has no ambient input - `advancePhase` is a pure function of the clock record (`src/farmbench/engine/clock.ts:100-131`).

## What is broken or missing

- No defect found. The only caveats: trace equality is not asserted anywhere at runtime (the attempt manifest records terminal hash and simulated days, not a tick trace), and hour-window accruals (stage 3) are deterministic but use a different phase length than the tick count, which does not break comparability between identical runs.
- `mixedRulesetRejection` is a defensive no-op (`lat.md/architecture.md#Rulesets and comparability`), so there is no live mixed-ruleset path to compare against - by design.

## How to fix

- Optional: record a compact phase trace digest (e.g. hash of `(tick, phase, stateHash)` at each commit) in the attempt manifest so "two seed-1 years are identical" becomes checkable evidence instead of an inference.

## Evidence

- `src/farmbench/engine/run-config.ts:210-241`; `src/farmbench/engine/systems.ts:75-118`; `src/farmbench/engine/tick.ts:87-163`.
- `src/farmbench/core/rng.ts#uniform`; `src/farmbench/core/canonical.ts#canonicalHash`; `src/farmbench/engine/clock.ts:100-131`.
- `lat.md/simulation.md#Determinism`; `lat.md/architecture.md#Rulesets and comparability`.
- Runtime: not re-probed (no dispatcher probe in this audit).
