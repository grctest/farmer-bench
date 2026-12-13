# Stages 3-4 - State population and guard invocation

Lens: do tools that copy catalog data into state store only ids, and is
`assertNoCatalogReferences` actually called on commit and reload?

## Stage 3 - State population

**What the code does.** Seams under `src/farmbench/engine/state/` hold ids and values:
`FieldState.cropStand.cropId`, `inventory[].productId`, machine `machineId`, herd `speciesId`
(`src/farmbench/engine/state/field-state.ts:298`, `379`, `392`, `422`, `439`). A grep of
`src/farmbench/engine/state/*.ts` for catalog imports finds only:

- `invariants.ts:13` - the grain-handling JSON used as validation data (a read-only lookup, not
  stored in state);
- `opening-scenarios.ts:8` - a type-only import of `LoadedCatalogBundle`.

**Opening state.** `buildStartingState` reads catalog rows and writes derived scalars and ids;
the property test proves the opening state shares no catalog objects
(`tests/property/engine/state-canonical.test.ts:132-135`) and that mutating a catalog clone
after construction does not change `stateHash` (`:147-161`).

**One writer worth noting.** `src/farmbench/engine/facade.ts#applyFieldZones`
(`facade.ts:361-389`) is a facade state writer that returns
`{ ...run, state: createFieldZones(...) }` without the assert/detach boundary used by
`endPhase`. Its only callers are `tests/unit/land-fixes-zones-advisories.test.ts:29,55,64,69`;
it is not re-exported by the public engine barrel (`src/farmbench/public/engine-core.ts:70-81`).
`createFieldZones` assembles zone ids, `FieldHistoryEntry` values and copies of field soil
(`src/farmbench/engine/field-zones.ts:465-530`), so no catalog object flows today. Recorded as
a Low boundary inconsistency (CAT-04).

## Stage 4 - Guard invocation

**Live callers of `assertNoCatalogReferences`:**

| Boundary | Caller |
|---|---|
| Run creation | `src/farmbench/engine/facade.ts:219` (`createRun`) |
| Restore, pre-clone | `facade.ts:269` (`restoreRun`) |
| Restore, post-clone | `facade.ts:279` |
| Phase tick, before | `facade.ts:307` (`endPhase`) |
| Phase tick, after detach | `facade.ts:349` |
| Session boot | `src/farmbench/runner/dispatcher.ts:396` (`createSession`) |

`detachCatalogReferences` is invoked at `facade.ts:343-349` between the two endPhase checks.

**What the guard checks.** `src/farmbench/engine/state/catalog-reference.ts`:

- `collectObjectReferences` walks arrays, Maps, Sets and plain objects by identity, deduped
  (`catalog-reference.ts:5-31`).
- `sharedCatalogReferences` compares state objects against the bundle's cached object graph and
  a row-fingerprint backstop (`:96-104`, `:78-94`).
- `assertNoCatalogReferences` throws `TypeError` naming the count (`:106-117`).
- `detachCatalogReferences` clones shared objects with `structuredClone` and exempts the clones
  from later fingerprint checks (`:124-196`).

**Gap.** In the interactive invoke path, a handler's returned state enters the session after only
`assertStateInvariants` (`dispatcher.ts:1528-1556`), and is assigned at `dispatcher.ts:1608`;
`assertNoCatalogReferences` is not applied there. See CAT-02.

**Verdict.** Guard is live at all persistence boundaries and at session boot, and detached at
commit. The dispatch boundary itself relies on the next `end_phase` check.
