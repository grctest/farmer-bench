# Stage 7: Comparability

Confirm a pivot run stays deterministic and comparable under the same ruleset
with the enlarged domain set.

**Verdict: Functional by construction; runtime not re-probed.**

| Field | Evidence |
| --- | --- |
| Tool/schema | CLI/runner season entry points |
| Registration/availability | Single ruleset `realism_v1` (`engine/run-config.ts#resolveRunConfig`) |
| Handler | `createRun` / `endPhase` / `runTick` |
| Engine mutation | No domain-dependent physics selection |
| Scheduler/Night caller | The same canonical order runs every phase |
| Persisted state/invariants | Canonical hashing and invariant gate per `lat.md/simulation.md#Determinism` |
| Observation/alert | System names and domains both visible for comparison |
| Ledger/NAV | Unaffected by the system-set contract |
| Source symbol | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`, `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Evidence class | source-verified |

## What works

- The system set is catalog-driven, the RNG is seed/stream/day/phase addressed
  (`core/rng.ts`), and the ruleset is pinned, so the same seed with a larger
  domain set runs the same physics with different state inputs.
- `lat.md/architecture.md#Rulesets and comparability` matches the code:
  no ruleset switch, one frozen system set, one leaderboard.

## What is broken or missing

- Not runtime-verified here. Source arithmetic can show invariance but cannot
  prove a particular dispatcher path succeeds; no probe was authorized.

## Fix

None for the contract. Runtime confirmation would require an authorized
fixed-seed run before/after activation.
