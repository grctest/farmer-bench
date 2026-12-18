# Stage 5 — Round trip at `--seed 1`

**Question:** do `baseline` and `renamed` produce identical state transitions for the same model output?

## Static parity argument (source-verified, not runtime-probed)

For an identical sequence of model tool calls, the two profiles must produce identical canonical state:

1. `applyPromptPerturbation` returns a string only (`perturbation.ts:222–257`); it cannot touch state.
2. `providerToolsForSession` renames only adapter-visible schemas (`prompt.ts:1083`), not state.
3. `translatePerturbedCall` restores the canonical name exactly and copies argument content (`perturbation.ts:180–201`); the `renamed` profile changes neither arg values nor arg keys.
4. `invokeBatch` → `invokeToolCore` → `findTool` sees the same canonical name/args in both runs (`dispatcher.ts:1146, 1812–1822`), so the same handlers run against the same seeded state.
5. Run-config provenance (including `perturbationProfile`) is attached with `Object.defineProperty(..., enumerable: false)` in `src/farmbench/runner/run-provenance.ts#applyRunProvenanceToState` (lines 130–153), explicitly "never in hashed farm state". So stamping `renamed` vs `baseline` does **not** change `canonicalHash(state)`.

**Conclusion:** at a fixed seed with identical calls, `snapshot(run).stateHash` is identical across `baseline` and `renamed`. This is a static derivation; runtime behavior was not re-probed.

## Committed evidence (committed-artifact)

- `lat.md/tests/unit-providers.md` lines 105–107 and `tests/unit/providers/provider-observability.test.ts#renamed tool aliases translate back without changing state parity` (lines 43–73) assert equal `stateHash` and a canonical `get_observation` toolCalls entry.
- **But the test is vacuous for mutations (F4, MEDIUM).** It feeds the literal `get_observation_v2` to *both* sessions. The baseline session has no suffix to strip, so `canonicalToolName` passes it through, `findTool` fails, and baseline receives `UNKNOWN_TOOL` (`dispatcher.ts:1149–1176`); the renamed session strips it and performs a read-only `get_observation`. Both leave state unchanged, so the `stateHash` equality at lines 70–72 passes without any state mutation being exercised. No mutating tool (e.g. a work-order or cash tool) is covered.

## The literal CLI probe is non-exercising

`bun run src/farmbench/cli.ts run --seed 1 --perturbation {baseline,renamed}` selects the default driver `noop_loop` (`src/farmbench/cli/commands/run.ts:197–202`). `runDispatcherNoopYears` issues only canonical `end_phase`/`end_day` calls with empty args (`src/farmbench/runner/dispatcher-scripted.ts:88–98`) and applies perturbation only as non-enumerable provenance (line 60–73). Therefore this probe **never calls `translatePerturbedCall`** and would show equal state hashes for the wrong reason. Exercising translation via the CLI requires `--driver ai --provider ... --model ...` (`run.ts:206,226`), i.e. a live provider, which the operator has not authorized. This is recorded as F8, not executed.

## What works

- Static parity is sound for the `_v2` profile given identical calls.
- No renamed tool name can enter state: reads and alerts are canonical (see [07-settlement.md](07-settlement.md)).

## What is broken or missing

- The only committed parity test cannot detect a mutated-vs-unmutated divergence (F4).
- No committed end-to-end `--seed 1` baseline-vs-renamed hash artifact (F8).
- No production verifier consumes such an artifact (F1).

## Fix

- Rewrite the parity test to send the correctly-perturbed call per profile (baseline `get_observation`, renamed `get_observation_v2`) **and** include at least one mutating canonical call with identical args, asserting equal outcome codes and equal `stateHash`. See F4.
- Add a deterministic scripted dispatcher probe at seed 1 that records terminal `stateHash` and canonical call hashes for both profiles. See F8.
