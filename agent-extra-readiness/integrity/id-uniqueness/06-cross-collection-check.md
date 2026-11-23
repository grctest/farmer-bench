# Stage 6 — Cross-collection check

## Question

After re-buy, do all twelve collections plus machine/operator ids remain collision-free *across* collections, and are id references still valid?

## Intended contract (docs)

`lat.md/invariants.md#Invariant hub` (line 11) claims the hub enforces "uniqueness across the twelve id collections plus bound machine and operator." `lat.md/state-seams.md#Catalog references` (line 33) says state is forbidden from embedding catalog objects "so a catalog edit cannot silently change a stored run," with `assertNoCatalogReferences` as the guard (line 35). `lat.md/architecture.md#Run lifecycle` says catalog identity is bound by hashed bundle.

## What works

- Per-collection uniqueness is real: `src/farmbench/engine/state/invariants.ts#assertUniqueIds:789-844` calls `assertUnique` (`:847-851`) on 13 collections plus `boundMachineIds`/`boundOperatorIds`. Probe `crosscollection.ts` control: duplicating a machine id throws `state contains duplicate machine IDs`.
- `boundMachineIds`/`boundOperatorIds` (`work-orders.ts:1253-1278`) are live in both the invariant (`invariants.ts:842-843`) and the `sell_machine` guard (`machinery.ts:456`), so active-order duplication is detected.
- The full-year harness computed a combined multiset over all 15 id sets at every snapshot: `crossDupeTicks: 0` across 1095 snapshots of a season with a machine pivot.

## What is broken or missing for an AI agent

- **No global uniqueness.** Probe `crosscollection.ts`: injecting a machine whose `machineId` equals a herd id (`H-001`) **PASSES**; a notice id equal to a field id (`F-001`) **PASSES**. The invariant enforces distinctness only within each named array, not across the id space the docs describe. With prefixed ids this is usually masked, but the minted `M-11` / catalog-named ids show the namespaces are not actually disjoint by rule.
- **No referential integrity.** Probe `crosscollection.ts`: a `WO-900` work order with `machineId: 'M-DOES-NOT-EXIST'` and status `complete` **PASSES** the invariant. Combined with stage 4, a terminal work order whose id was freed by `sell_machine` is silently rebound when the id is reissued — exactly the "removed-then-re-added entity inherits an id still referenced by another reference" case the prompt targets.
- **The catalog-reference guard is not live.** `assertNoCatalogReferences` (`catalog-reference.ts:45`) has no caller in `src/` or `scripts/`; only `tests/property/engine/state-canonical.test.ts:134,142` uses it. The doc's promise that state cannot point into catalog data is unenforced at runtime.
- **"Twelve collections" is inaccurate.** `assertUniqueIds` lists 13; `ID_PREFIXES` has 12 kinds but four (`implement`, `bin`, `policy`, `document`) have no top-level invariant collection, while six invariant collections (term loan, structure, apiary, event, obligation, notice, scheduled) have no `ID_PREFIXES` entry.

## Fix

1. Extend `assertUniqueIds` (or a new `assertGlobalIdUniqueness`) to build one multiset over all collections plus bound ids and reject any id string seen twice.
2. Add referential checks: every non-null `workOrder.machineId`/`operatorId` must resolve to an existing machine/worker regardless of status (or be explicitly tombstoned).
3. Call `assertNoCatalogReferences` from the invariant hub, or document why it is test-only; reconcile the collection count in `lat.md/invariants.md#Invariant hub`.

## Evidence citations

`--seed 1` probe `crosscollection.ts` (`same id across machine+herd collections: PASSES`, `notice=field: PASSES`, `work order referencing a missing machine id: PASSES`, `duplicate within machines: THROWS`); `fullseason.ts` (`crossDupeTicks: 0`); `src/farmbench/engine/state/invariants.ts#assertUniqueIds:789-844`, `#assertUnique:847-851`; `src/farmbench/engine/scheduler/work-orders.ts#boundMachineIds:1253`, `#boundOperatorIds:1268`; `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45`; `lat.md/state-seams.md#Catalog references`.
