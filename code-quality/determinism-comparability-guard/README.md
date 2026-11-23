# Determinism and comparability guard — read-only audit

This folder audits FarmBench's core reproducibility promise: **a seed must recreate the same dated occurrences — same weather, buyers and bids, events, pests, yields and shocks on the same days — and an identical canonical hash, so score differences come from agent decisions and not from hidden randomness or unordered iteration.**

> **ANALYSIS ONLY — no repository files were changed.** Every instruction in `code-quality-prompts/12-determinism-comparability-guard.md` that says "apply/fix/verify/repair" was interpreted as "describe the exact proposed change in `findings-and-fixes.md`". The only files written are the Markdown documents in this folder. Probe scripts were written outside the repository (`/tmp/opencode/`) and deleted from the repository tree; no source, test, config, `lat.md/`, `README.md`, golden fixture, or reference-year baseline was touched. No live model provider was invoked — only the deterministic `createRun`/`endPhase` engine path and the `noop_loop` / `scripted_farm_year` CLI drivers at fixed seeds.

## Scope and method

- Grounded first in the non-test design docs: [[lat.md/simulation#Determinism]], [[lat.md/design-decisions#Determinism first]], [[lat.md/design-decisions#Comparability contracts]], [[lat.md/design-decisions#Hash order]], [[lat.md/design-decisions#Realism behind data presence]], [[lat.md/weather]], [[lat.md/events-markets]], [[lat.md/marketing-channels]], [[lat.md/validity]], [[lat.md/testing]], [[lat.md/core-primitives]], and the root `README.md`.
- Verified every section-4 symbol against real source with file/symbol/line citations: `RNG_STREAMS`, `uniform`, `drawUniform`, the prefix cache, `CANONICAL_SYSTEM_ORDER`, `assertSameSystemSet`, `standardSystemNames`, `canonicalHash`, `compareCodeUnits`, the dated-occurrence producers (weather, markets, events, supply shocks, yield noise), the finance Night composer, and the ruleset gates in `run-config.ts` / `grid-tick.ts`.
- Ran read-only evidence commands: two full fixed-seed engine seasons (1,460 ticks each) with per-tick canonical hashes and per-day weather/bid/event extraction; three independent cross-process repeats; a seed-2 contrast season; a standard-vs-realism opening-state diff; repeated CLI runs with both deterministic drivers; `bun run reference:check`; `bun test tests/golden`; the determinism/parallel/RNG test set; and `bun run check` (reached `bun test` before the command timeout).

## Verdict

**The seeded world is internally reproducible, but the benchmark's public "standard run" identity is not unique.** Two runs at seed `1` matched on all 1,460 canonical hashes and all 365 dated-occurrence days (weather, cash bids, prices, events) — and three separate bun processes reproduced the same final hash `bc088f62…0dfb`. Stream addressing, fixed system order, locale-free canonical sorting and Night post order are intact, and realism structures are correctly absent from standard runs. The comparability gaps are at the *entry points*: `createRun({seed})` and `createRun({seed, rulesetId:'standard'})` produce **different canonical states** (the latter adds `competitors`, `climate.enabledExtremePack` and `runConfig`), so `--ruleset standard` cannot reproduce the golden/reference hashes pinned to the default path; and with `FARMBENCH_SEED_MODE=random` (the default) a `farmbench run` with no `--seed` is not reproducible at all. Separately, the aggregate `bun run check` gate is currently red because of one unrelated, stable test failure in `tests/unit/agent-readiness-v2-crossfile.test.ts:56`.

## Document index

| Step | Document | One-line status |
|---|---|---|
| 1. Stream inventory | [step-1-stream-inventory.md](step-1-stream-inventory.md) | 79 named streams, all draw sites typed; no `Math.random`/wall-clock/derived-stream bypass reaches state or hash. |
| 2. Draw addressing | [step-2-draw-addressing.md](step-2-draw-addressing.md) | Draws keyed by seed/stream/day/phase/index; bounded prefix cache is output-neutral. |
| 3. Dated occurrences | [step-3-dated-occurrences.md](step-3-dated-occurrences.md) | Seed `1` twice: 1,460/1,460 hashes and 365/365 dated days identical; seed `2` differs. Includes comparison table. |
| 4. Order stability | [step-4-order-stability.md](step-4-order-stability.md) | Fixed system set/order, Night finance post order, `compareCodeUnits` sorting all verified. |
| 5. Ruleset isolation | [step-5-ruleset-isolation.md](step-5-ruleset-isolation.md) | Standard allocates no zones/grid and grid tick self-gates; but explicit `rulesetId:'standard'` adds non-physics state and changes the hash. |
| 6. Validation | [step-6-validation.md](step-6-validation.md) | `reference:check`, golden (5), determinism (27) pass; `bun run check` blocked by one unrelated test; `lat check` tool unavailable. |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-06 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- The live no-action season is `createRun({seed})` → 1,460 × `endPhase` → `snapshot().stateHash` (`src/farmbench/engine/facade.ts:90,232,312`). The golden no-op test uses exactly this implicit path (`tests/golden/noop-run.test.ts:52`), so golden hashes pin a run with **no** `runConfig`.
- `CANONICAL_SYSTEM_ORDER` is 16 names with `clock` driven by `runTick` and `scoring`/`observation` as reporting passes (`src/farmbench/engine/tick.ts:18-35`); `standardSystemNames` builds a subset that `assertSameSystemSet` enforces and `validateSystemOrder` orders (`src/farmbench/engine/tick.ts:105-141`, `src/farmbench/engine/systems.ts:135-211`).
- Canonical hashing is single-vendor `@noble/hashes` SHA-256 over code-unit-sorted JSON; `Map`/`Set`/object keys are explicitly sorted and `-0` is normalized (`src/farmbench/core/canonical.ts:37-45,105-169,180-182`). No `localeCompare` or `Intl.Collator` appears anywhere in `src/farmbench`.
- The only wall-clock and `randomUUID` uses are in metadata/persistence/provider/performance/lock paths (`logging.ts`, `persistence/*`, `providers/*`, `validity/performance.ts`, `runner/dispatcher.ts` telemetry IDs) and in `settings.ts#resolveSeed` when `seedMode === 'random'` — none reach the canonical state hash. With `--seed` or `FARMBENCH_SEED_MODE=fixed`, seeds are deterministic (`src/farmbench/cli/commands/run.ts:156-157`, `src/farmbench/settings.ts:76-81`).
- `weatherForRunDay`/`dailyWeather` are pure functions of `(seed, day)` on the `weather` stream (`src/farmbench/engine/weather.ts:303,1359`); the season-level wet/dry Markov chain is memoized per seed but recomputes deterministically (`weather.ts:206-258`), so module-level caches do not perturb replays.
