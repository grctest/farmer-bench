# Code-quality prompt: The immutability steward

You are improving FarmBench's state discipline by replacing in-place mutations of `FarmState` with spreads into new objects, so identity-based caching and tick-boundary invariants remain safe. The purpose is to guarantee that a snapshot taken before a phase cannot be silently changed by work done after it, which would corrupt replay, observation, and scoring.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` and `CONTRIBUTING.md` in the root of the project. Focus especially on:

- `lat.md/design-decisions.md#Immutable state` — snapshot identity caching, spreading into new objects, and invariant validation at the tick boundary.
- `lat.md/state-model.md`, `lat.md/state-seams.md` — the core/extended shape and per-domain state modules.
- `lat.md/invariants.md` — the single fail-fast gate that runs on every tick and snapshot read.
- `lat.md/simulation.md#Farm state and invariants` — where extended seams are canonically omitted.

From these documents first, understand which structures are treated as immutable and why identity caching depends on it, so the refactor never breaks determinism by accident.

## 2. Adopt the role

Adopt the perspective of a senior engineer enforcing immutable state updates across the engine and tool handlers. Replace mutations with new object/array values, preserve canonical omission of absent extended keys, and keep every state transition's field order stable for hashing. Work from a fixed seed (for example `--seed 1`) and do not invoke a live model provider without explicit operator authorization.

## 3. Trace the immutability loop

For each state-touching code path, eliminate shared mutable references:

1. **Find mutations** — locate assignments into state objects, `push`/`splice` on state arrays, and direct writes to nested domain records.
2. **Return new state** — rewrite each path to spread into a new object and map/filter into new arrays, leaving the previous state untouched.
3. **Preserve canonical shape** — omit absent extended keys exactly as before so standard-run hashes remain legacy-identical; do not add `undefined` keys.
4. **Keep order stable** — do not reorder object keys or array elements during a rewrite, since hash order is fixed and observable.
5. **Verify cache safety** — confirm `snapshot` and `navSnapshot` still cache by state identity and return consistent values for the same state object.
6. **Validation** — run `bun run check`, golden tests, `bun run reference:check`, and invariant-violation tests.

## 4. Verify reality against intent in the codebase

Check the real mutation sites and cache contracts before editing:

- `src/farmbench/engine/facade.ts#snapshot`, `#navSnapshot` — identity-keyed caches that require immutability.
- `src/farmbench/engine/state/types.ts#FarmState` — the compatibility hub and optional extended seams.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — the tick-boundary gate.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/runner/dispatcher.ts` — where state transitions and tool mutations originate.

## 5. Scope guardrails

Do not remove or rewrite working code unless you have proven exact duplicated functionality and the fully modular replacement is integrated. Do not change physics, values, canonical key order, or ruleset behavior, and do not touch `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, or `agent-*` outputs.

## 6. Deliverables

Create a folder named `code-quality/immutability-discipline/` in the root of the project. Within it create a `README.md` index, one document per step in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Apply the rewrites in place and attach `bun run check`, golden, reference-year, and invariant-test output as evidence that hashes and behavior are unchanged.
