# Step 2 — Return new state

Trace each state-touching path and confirm it spreads into a new object instead
of mutating the previous one. Analysis-only: no code changed.

## Tick boundary

- `src/farmbench/engine/tick.ts:95-98` builds the tick's state as
  `{ ...state, clock: advancePhase(state.clock) }` — a new root with a new
  clock; `src/farmbench/engine/clock.ts:100-130` returns `{ ...clock, ... }`.
- `src/farmbench/engine/tick.ts:99-101` rebinds `current = system.run(current,
  systemContext)`; the previous state is never edited.
- `src/farmbench/engine/tick.ts:102-105` validates the new `current` and returns
  it; invariants (`assertStateInvariants`) are validators, not mutators.
- `src/farmbench/engine/facade.ts:300-307` wraps the tick result with
  `detachCatalogReferences(...)` (which itself copies on change —
  `src/farmbench/engine/state/catalog-reference.ts:76-131`) and returns
  `{ ...run, state: advanced }`.

## Run creation / restoration

- `src/farmbench/engine/facade.ts:145-168` rebuilds state through
  `buildStartingState`, `applyRunConfigToState`, and a `{ ...state, competitors: … }`
  spread.
- `src/farmbench/engine/facade.ts:221-228` deep-isolates with `structuredClone`
  and then spreads `fields: cloned.fields.map(field => ({ ...field, soil: … }))`.
  This is why `restoreRun` cannot alias the caller's snapshot.

## Domain/system transitions (representative)

- `src/farmbench/engine/ledger.ts:161-…` rebuilds `accounts` with `.map` and
  appends postings from a fresh array; `postLedgerEntry` returns new state.
- `src/farmbench/engine/effects.ts:118-201` (`applyEffect`) and the finance
  night helpers rebuild `next` state rather than writing into it.
- `src/farmbench/engine/crop-operations.ts:260,390,985,1050`,
  `src/farmbench/engine/crop-completion.ts:676,769,1208,1385`,
  `src/farmbench/engine/scheduler/zone-commit.ts:105` — copy-then-index-write
  on `fields`, then `{ ...state, fields }`.
- `src/farmbench/engine/memory.ts:535-629` (`applyMemoryPatch`) rebuilds
  `sections`, `archive`, and `entries` and returns a new `MemoryState`.
- `src/farmbench/engine/land-enterprises.ts:246-257` and
  `src/farmbench/engine/owner-exposure.ts:79-83` use copy-then-`delete` for
  canonical omission (see step 3).

## Tool path

- `src/farmbench/runner/dispatcher.ts:1439` takes `result.state` from the tool
  as `nextState`; optional post-processing rebinds again via spreads
  (`:1443-1447`, `:1457`).
- `src/farmbench/runner/dispatcher.ts:1459` commits with
  `let nextRun = { ...session.run, state: nextState }`; `session.run` is only
  reassigned to that new object (`:1475`), never edited in place.

## Why this matters for rollback

`src/farmbench/runner/session-snapshot.ts:67-99` captures `run: session.run`
by reference, and `:106` restores `session.run = snapshot.run`. This
reference-based rollback is only correct because run/state objects are never
mutated in place. `src/farmbench/runner/session-snapshot.ts:136-150` likewise
resets identity caches (`session.snapshotCache = null`) after rollback.

## Proposed changes

None required to the rebind paths. Defensive/process proposals are text-only in
`findings-and-fixes.md` (M-01, L-01, L-02, L-03).
