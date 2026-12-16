# Testing prompt: Determinism and ruleset-equivalence auditor

This is **not** a production strategy. It is a comparability audit: verify that the same seed replays bit-identically under varied call patterns, and that `realism_v1` runs stay identical across processes and locales. These are the contract claims that make benchmark scores meaningful.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/simulation.md` — Determinism and stream isolation; `lat.md/architecture.md` — Rulesets and comparability.
- `lat.md/state-model.md` — Canonical envelopes and hashing; `lat.md/provenance-integrity.md` — hashing/sealing chains.
- `lat.md/scoring.md` — Rankability and validity gates; `lat.md/season-workflows.md` — common seed sets.
- `lat.md/validity.md`, `lat.md/validity-evidence.md` — publication gates and metamorphic evidence.
- `lat.md/catalog.md` and `lat.md/catalog-domains.md` — catalog bundles and content hashes pinned into provenance.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what "bit-identical" means here.

## 2. Test objective

Adopt the perspective of an auditor replaying a fixed seed with: (a) different `callId` values and batch groupings, (b) legacy records that omit the ruleset id vs current `realism_v1` records, where physics should not change, (c) the same season across repeated processes and locales, and (d) modified domain draws to confirm stream isolation (a change in weather must not perturb markets). Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Stream isolation** — each RNG stream addressed by seed/stream/day/phase/index; no cross-domain bleed.
2. **Canonical hashing** — state, prompts, catalogs, and results hash identically across processes/locales.
3. **Call-pattern invariance** — batching and `callId` choices must not change final state identity.
4. **Ruleset contract** — `realism_v1` is the sole ruleset and `resolveRunConfig` always stamps it; absent zone/grid/cohort keys are legacy-identical.
5. **System order** — `runTick` throws on a divergent system set rather than silently changing physics.
6. **Season seeds** — `assertCommonSeasonSeedSet` rejects mismatches; replicate seeds derived deterministically.
7. **Evidence** — metamorphic/nightly harness results match the published gates.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended. Specifically inspect:

- `src/farmbench/core/rng.ts#RNG_STREAMS`, `src/farmbench/core/canonical.ts#canonicalHash`, `src/farmbench/engine/state/canonical.ts`, `src/farmbench/engine/state/model-canonical.ts`.
- `src/farmbench/engine/tick.ts` (`CANONICAL_SYSTEM_ORDER`, `runTick`), `src/farmbench/engine/run-config.ts` (`resolveRunConfig`, `SPATIAL_DEFAULTS`, `resolveSpatialConfig`), `src/farmbench/engine/systems.ts`.
- `src/farmbench/season/manager.ts` (`assertCommonSeasonSeedSet`, `effectiveSeedFor`, `planSeasonAttempts`), `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/persistence/archive.ts`.
- `src/farmbench/validity/metamorphic.ts`, `src/farmbench/validity/nightly-harness.ts`, `src/farmbench/validity/gates.ts`, `src/farmbench/validity/calibration.ts`, `src/farmbench/engine/verification.ts`.
- `docs/reference/scripted-year-baseline.json`, `tests/golden/**`, `src/farmbench/version.ts` (version/schema pins).

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Never mix rulesets on one comparison or leaderboard, and do not regenerate golden/reference fixtures to hide a divergence; report the impact instead.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/determinism-and-ruleset-equivalence-auditor/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per invariant, citing the relevant `lat.md` docs and source files, recording hashes and any divergences, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
