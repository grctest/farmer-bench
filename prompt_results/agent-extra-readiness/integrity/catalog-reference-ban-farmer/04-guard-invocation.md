# Stage 4 — Guard invocation

## Question

Is `assertNoCatalogReferences` actually called on commit and reload, as the docs imply?

## Intended contract (docs)

`lat.md/state-seams.md#Catalog references:31-35` calls `assertNoCatalogReferences` "the reachability guard that rejects state pointing into catalog data." `lat.md/invariants.md#Invariant hub:7-11` says `assertStateInvariants` is the single entry point callers use and runs on every tick and snapshot read. A reader would conclude the catalog-reference ban is enforced beside the state invariants.

## What works

- The helper itself is correct and self-contained. `src/farmbench/engine/state/catalog-reference.ts#collectObjectReferences:5-32` walks arrays, maps, sets, and plain objects by object identity; `#sharedCatalogReferences:35-42` intersects state and catalog object sets; `#assertNoCatalogReferences:45-55` throws a descriptive `TypeError`.
- It is tested directly: `tests/property/engine/state-canonical.test.ts:134` asserts clean state does not throw and line 142 asserts an embedded catalog record does throw.

## What is broken or missing for an AI agent

- **Zero production callers.** A whole-repository search for `assertNoCatalogReferences` returns only the definition in `catalog-reference.ts` (lines 45, 49 — the second being its own internal call to `sharedCatalogReferences`) and the property test. There is no call in `src/` or `scripts/` — not in `createRun`, `endPhase`, `restoreRun`, `commitSessionPhase`, `writeSnapshotImpl`, or `assertStateInvariants`.
- **`assertStateInvariants` does not call it.** `src/farmbench/engine/state/invariants.ts` composes clock, ledger, scheduler, soil, and domain checks; the catalog-reference guard is absent from the hub, so the "single entry point" does not cover the ban.
- **Runtime consequence (probe):** after 200 seed-1 phases the state has one live catalog alias; `assertNoCatalogReferences(state, catalog)` throws `TypeError: farm state embeds 1 catalog object reference(s)`, yet the run advanced all 1460 phases with `end_phase:OK` / `end_day:OK` and no rejection. The ban is therefore advisory/test-only, not a live guard.
- The agent has no tool or observation field that reports guard status (stage 1), so it cannot detect the violation through the public surface.

## Fix

1. Import and call `assertNoCatalogReferences(state, catalog)` in `src/farmbench/engine/facade.ts#createRun:154` (beside `assertStateInvariants`), in `#endPhase:269-272` on validating ticks, and in `#restoreRun:210-211` after the clone.
2. Add the guard to the persistence commit path `src/farmbench/runner/session-commit.ts#commitSessionPhase` (which has the session's `run.catalog`) before `writeSnapshotImpl`, so no aliased state can be persisted.
3. Alternatively fold it into `src/farmbench/engine/state/invariants.ts#assertStateInvariants` by threading an optional catalog argument through every caller; the explicit call sites in (1) are the smaller change and keep the guard's two-argument contract intact.
4. Add a regression test asserting that a run whose tick produced a catalog alias is rejected at commit.

## Evidence citations

`src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45-55`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/facade.ts#createRun:154`, `#endPhase:269-272`, `#restoreRun:210-211`; `tests/property/engine/state-canonical.test.ts:130-145`; `--seed 1` probe fields `guard.staticProductionCallersOfGuard`, `guard.sharedRefsAfterPlant`, `season.checkpoints.t365.sharedCatalogRefs`, `silentMutation.before.guardWouldReject`.
