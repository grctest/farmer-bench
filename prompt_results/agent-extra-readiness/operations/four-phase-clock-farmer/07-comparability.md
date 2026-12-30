# Comparability

## Scope

Do two `--seed 1` years produce identical tick/phase traces under the ruleset?

## Contract

- `lat.md/architecture.md#Rulesets and comparability` describes one pinned realism system set, one seed-addressed RNG, and `realism_v1` as the sole ruleset.
- `resolveRunConfig` forces `rulesetId: "realism_v1"` (`src/farmbench/engine/run-config.ts`), and `endPhase` asserts the exact system-name set via `standardSystemNames` / `assertSameSystemSet` (`src/farmbench/engine/tick.ts:126-146`).
- Canonical hashing and stateless seeded draws are defined in `lat.md/simulation.md#Determinism`; `CANONICAL_SYSTEM_ORDER` is the fixed order used by both runs.

## Runtime evidence (seed 1)

Probes: `probes/probe-comparability.seed1.ts` and `probes/probe-sleep.seed1.ts`.

- Two independent `createRun({ seed: "1" })` calls produced the same opening state hash:
  `779448e90f04d10decbd77c376e4690f19b99fd2740c07cf261ab5923f7b1517`.
- Both pure 1460-tick tick/phase traces hashed identically:
  `00b43880b85c474523f79d076de59ff3b02588d54bae171ec7c03c2629c7d964`.
- Two independent seed-1 dispatcher runs reached tick 8 by different paths (one 2-day sleep, one manual 8-tick stepping with reflection close) and finished with the same clock and the same state hash:
  `11c0c7b3856e8d54189fe608f31443ea9faa57bc0e471d7fecd5b5c10ae99bf3`.
- Focused tests `bun test tests/unit/engine/clock.test.ts tests/unit/engine/tick.test.ts tests/unit/engine/tick-completeness.test.ts tests/property/engine/seasonal-boundaries.test.ts` passed (22 pass / 0 fail), including full-year tick/phase consistency and exact-set assertions.

## Verdict

**Pass.** Fixed-seed runs are tick-for-tick and state-for-state comparable on the tested horizon; the system set and order are enforced on the production path.

