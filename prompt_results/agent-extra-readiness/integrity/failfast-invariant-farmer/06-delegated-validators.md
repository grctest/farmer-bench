# Stage 6 — Delegated validators: are the domain validators invoked, and at every boundary?

Prompt stage: §3.6 "Delegated validators — check whether domain validators are actually invoked on every tick, tool commit and persisted read, not only on a subset."
Prompt §4 specifically asks to find the live callers of `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## Contract as documented

`lat.md/invariants.md` (:7, :15): the hub is a single composition root, runs cross-cutting rules then delegates in a fixed order, and "the same entry point runs after each validated tick and on persisted reads". Delegated modules avoid cross-domain imports so a failure names one subsystem. `lat.md/simulation.md#Farm state and invariants` (:39): dozens of focused checks in a fixed sequence.

## What the hub actually composes

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (:127-240) starts with `schemaVersion === 1` and then makes **81 distinct top-level check calls** (counted in the function body), plus a per-work-order coverage loop (:178-187). They include:

- cross-cutting: `assertClock`, `assertUniqueIds`, `assertMachineInstallSeam`, `assertNonNegative`, `assertMemoryState`, `assertFinance`, `assertLedger`, `assertLeaseRentObligations`, `assertWorkOrders`, `assertCropStands`, `assertSoils`, `assertFieldChemicalState`, `assertStorageAssignments`, `assertStructureReferences`, `assertMarket`, `assertEvents`, `assertElevatorSettlements`, `assertFoodSafetyState`, `assertComplianceState`, `assertCoopState`;
- per-domain modules: `invariants-community.ts`, `invariants-extra.ts`, `invariants-foundation.ts`, `invariants-insurance.ts`, `invariants-livestock.ts`, `invariants-sensing-marketing-water.ts`, `invariants-waste.ts`, `manure-invariants.ts`, `invariants-advanced-systems.ts`, `invariants-standing-reload.ts`, plus `harvest-summary.ts`, `infrastructure-assets.ts`, `bin-entry.ts`, `drying.ts`.

Every symbol imported at the top of `invariants.ts` (:54-119) is called somewhere in the body. I checked each import against its call site; none is imported and forgotten. In particular the four validators the prompt calls out by name are live: `assertAdvancedSystemsState` (:212), `assertInsuranceState` (:137), `assertManureStorageMassConservation` (:201), `assertPowerAvailabilityParity` (:142).

`assertStandingReloadRoundTrip` (`invariants-standing-reload.ts`, :22-97) is interesting: it serializes the state, `JSON.parse`s it, runs `parsePersistedState`, and compares neighbours, reputation keys and zero-delta adjustments. It is the hub's own internal re-use of the persisted-read validator, and it runs on every hub call.

## Live callers of the hub (production)

| Boundary | Caller chain |
| --- | --- |
| Tool commit | `invokeTool`/`invokeBatch` -> `invokeToolInternal` -> `invokeToolDispatch` -> `invokeToolCore` -> `assertStateInvariants` (`dispatcher.ts`, :944, :1766, :973, :997, :1620) |
| Phase tick (Night/pre-check) | `advanceInteractivePhase`/`advanceSessionPhase` -> `endPhase` -> `assertStateInvariants` (`phase-advance.ts`, :229, :109; `facade.ts`, :333) |
| Phase tick (post-tick) | `endPhase` -> `runTick` -> `assertStateInvariants` (`facade.ts`, :340; `tick.ts`, :117), only when `validate` |
| Persisted read | `readLatestSnapshot`/`readSnapshotStates`/`readOpeningState`/`readRun` -> `parseSnapshotRow` -> `assertStateInvariants` (`snapshot-storage.ts`, :354) |
| Manifest verify | `verifyRunManifest` (`run-manifest.ts`, :114) -> CLI/API verify |
| Effects | `applyEffects` (`effects.ts`, :115) |
| Scheduler tick | `runScheduler` (`scheduler/index.ts`, :1578) |
| Machinery repair tool | `machinery-repair.ts`, :463 |
| Opening / restore / zone facade | `createRun` (`facade.ts`, :218), `restoreRun` (:278), `applyFieldZones` (:382) |
| Scenario build | `buildStartingState` (`scenario.ts`, :831) |
| Migrations | `assertLegacyInvariants` (`run-store.ts`, :1054) |
| Verify route/CLI | `src/_elysia/app/src/routes/runs.ts`, :881; `cli/commands/verify-run.ts`, :28 |

## What works

- The hub is a genuine single composition root; I found no delegated validator that is defined and never invoked from it (the only hub-adjacent check outside it is the env-gated notice dedup, below).
- Failures attribute to a domain: each module is cross-domain-import free by construction, and each check throws a `TypeError` naming the subsystem.
- Optional seams return early when absent, so the standard opening remains valid while extended runs are checked.
- Because `applyEffects` and the scheduler each call the hub, a tick that mutates through those seams is doubly checked inside the tick, even on a day phase.
- `assertStandingReloadRoundTrip` proves the hub's persisted-read round trip on every invocation.

## What is broken or missing for an AI agent

1. **Not every boundary, only every validated one (HUB-02).** "Every tick" is false by default: the full hub runs on the Night pre-check and the Night->Morning post-check only (`facade.ts`, :329-347); the other three ticks run `assertSummaryInvariants` (`invariants.ts`, :243-273). Tool commits and persisted reads do run the full hub.
2. **Notice stable-id re-emission is not part of the hub (HUB-08).** `assertNoticeStableIdReemission` (`invariants-notice-dedup.ts`, :55-78) and `noticeDedupReport` (:18-47) are called only from `runTick` under `FARMBENCH_VALIDATE_SUMMARY === '1'` (`tick.ts`, :17-19, :110-115). The hub's `assertUniqueIds` checks exact notice-id uniqueness only (:1394-1401), so a suffixed twin (`N-2` beside `N`) passes the default gate. `lat.md/invariants.md` (:13) discloses the "when summary validation is enabled" qualifier, but the default path never enables it.
3. **The hub's cost is dominated by a reload check that belongs at the read boundary.** `assertStandingReloadRoundTrip` re-serializes and re-parses the entire state on every hub call (81-check hub, O(state)). This is the main reason the cadence was reduced to nightly (`lat.md/design-decisions.md`, :27 and `lat.md/validity.md`, :41 notes a Night grid tick measured around two seconds against a 50 ms budget). The performance pressure directly causes finding 1.
4. **`assertSummaryInvariants` is a separate, much narrower definition of "valid"** with no shared contract with the hub; it duplicates two checks and omits `assertClock` and every domain.

## Fixes

- Move `assertStandingReloadRoundTrip` out of `assertStateInvariants` and into `parseSnapshotRow` (where a reload genuinely happens) or a debug-only validation flag; this removes the dominant O(state) cost and makes every-tick hub validation affordable.
- Add `assertClock` to `assertSummaryInvariants` so the cheap tier at least rejects an inconsistent clock.
- Fold a cheap notice-id twin check into the hub (or run `assertNoticeStableIdReemission` on every tick instead of behind an env flag), since it is a pure read over already-bounded notices.
- Keep the per-domain module boundary: it is the strongest part of this design.
