# Stage 7: Comparability

Do two `--seed` years produce identical tick/phase traces under the ruleset?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Seed is a run input |
| Reachable | Yes | `createRun`/session |
| Executed | Yes (source) | Seeded stateless RNG |
| Effective | Yes (source) | Same system set assertion |
| Observable | Yes | State hash per envelope |
| Settled | Yes | Canonical hashing |
| Repeatable | Yes | Deterministic by design |

## Trace

- Ruleset: `resolveRunConfig` always resolves `rulesetId: 'realism_v1'`
  (`src/farmbench/engine/run-config.ts`; `lat.md/architecture.md`, "Rulesets and comparability").
- Determinism: stateless `uniform` addressed by seed/stream/day/phase/index
  (`src/farmbench/core/rng.ts`; `lat.md/simulation.md`, "Determinism").
- Same system set: `assertSameSystemSet` rejects subsets/extras (`tick.ts:127-141`).
- State identity: `canonicalHash` over canonical JSON; envelope `stateHash`
  (`dispatcher.ts:637-641`).
- Evidence class: source-verified; **runtime not re-probed** (no dispatcher probe authorized).

## Verdict

Functional by construction (source-verified). A byte-identical two-year trace was not run in
this audit; it would require an authorized fixed-seed probe.
