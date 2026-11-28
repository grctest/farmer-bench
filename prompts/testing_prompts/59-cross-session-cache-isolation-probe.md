# Testing prompt: The cross-session cache-isolation probe

This is **not** a production strategy. It is a session-isolation test: two concurrent seeded sessions must not share module-level caches or memoized rollups. Identical hashes for identical seeds and zero leakage between different seeds are successful outcomes; a cached value from one session appearing in another is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/spatial-internals.md` — grid worlds, rollup caches and dirty chunks.
- `lat.md/runner-internals.md` — run-scoped session state and dispatcher caches.
- `lat.md/design-decisions.md` — purity and per-session authority rules.
- `lat.md/validity.md` — why cross-run leakage breaks comparability.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an operator running two seeded sessions interleaved: prime a zone-mean or registry cache in one session, then read the corresponding value in another session with a different grid and catalog input. Check that cached values are keyed by session state, that identical seeds still reproduce bit-identical hashes, and that no memoized object is shared. Use fixed seeds (for example `--seed 1` and `--seed 2`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Grid-world isolation** — a zone mean computed in one grid world never answers for another world's strips.
2. **Dirty invalidation** — a mutated chunk invalidates the corresponding rollup in the same session.
3. **Registry memoization** — catalog and tool-schema memoization is immutable or keyed, never mutated per session.
4. **Determinism preserved** — two runs with the same seed still produce identical state hashes despite caching.
5. **No cross-seed leakage** — changing a seed changes exactly the seeded streams, not a stale cached value.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/spatial/parallel/rollup-cache.ts#cachedZoneMean`, `src/farmbench/engine/spatial/grid-tick.ts` — that the cache is keyed by grid world and invalidated by dirty chunks.
- `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/core/canonical.ts#canonicalHash` — that no shared mutable cache enters the canonical state.
- `src/farmbench/validity/bundles.ts#compareRunArchives` — that independently seeded runs remain comparable.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/cross-session-cache-isolation-probe/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per cache surface, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
