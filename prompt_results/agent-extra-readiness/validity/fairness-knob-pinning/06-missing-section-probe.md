# Stage 6 - Missing-section probe

Drop one evidence section and check whether publication fails closed.

## Static probe (source trace, no runtime)

| Dropped item | Effect | Fails closed? |
|---|---|---|
| `v1` section | `evaluateValidityGates` emits V1 via `missing()` (`src/farmbench/validity/gates.ts:469-481,1000-1002`) | **Yes** |
| `v1.committedRulesHash` | `rulesBound` false (`gates.ts:710-716`) | **Yes** |
| one divergent model from `v1.models` | remaining models still match each other (`gates.ts:666-680`) | **No** |
| `v1.models[].stance` (null) | `knobsSet` false (`gates.ts:688-699`) | **Yes** |
| `stanceSeparability` | `stanceSeparable = stanceSeparability === undefined \|\| ...` (`gates.ts:722-727`) | **No** |
| `v2`-`v9`, `v13` sections | each emitted as `missing()` | **Yes** |
| `nightly` (V11) | gate is not emitted (`gates.ts:537-539`) | **No** - check disappears |
| `disclosure` (V12) | gate is not emitted (`gates.ts:540-551`) | **No** - check disappears |
| `v10` on the CLI path | injected as `rankedAttemptCount: 0` (`src/farmbench/validity/publish-gate.ts:149-161`) -> V10 fails | **Yes** |
| `v10` on the scripts path | not injected; V10 absent | **No** - check disappears |
| verifier `recomputeCommittedSeedSetHash` | `commitmentVerified` false (`gates.ts:681-687`) | **Yes** |

This matches `lat.md/design-decisions.md:63`: mandatory sections fail closed, while "omitting a conditional section removes that check rather than failing it."

## What works

A missing V1 section, a missing knob value, a missing commitment verifier or a missing rules hash all block publication. That is the core fairness guarantee and it holds.

## What is broken or missing for an agent

1. Dropping a model row is not detected - the probe that matters most for fairness is the one that passes.
2. Dropping V11/V12 (and V10 on the scripts path) silently reduces the gate set; the default profile still publishes.
3. Dropping `stanceSeparability` silently passes, so the stance-pinning claim is unverified.

## How to fix

- Bind the model list to the season manifest (a dropped model becomes a mismatch).
- Require stance separability, or add it to V1's pass condition.
- On the scripts path, inject V10 like the CLI path does, and make disclosure/nightly mandatory (or actually use the strict profile).

## Evidence class

Source-verified static probe. Runtime not re-probed.
