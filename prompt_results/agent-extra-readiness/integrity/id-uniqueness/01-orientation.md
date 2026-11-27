# Stage 1 — Orientation

## Question

What uniqueness promise do the design docs make for the twelve id collections plus machine/operator ids, and what does the shipped code actually do?

## Intended contract (docs)

`lat.md/core-primitives.md#Identifiers` (lines 7–11) describes a branded id scheme: `[[src/farmbench/core/ids.ts#ID_PREFIXES]]` fixes a 12-kind prefix table, `createId`/`parseId` create and validate typed ids, `idSequence` extracts monotonic ordering, and `uniqueNoticeId` suffixes repeated notice bases "so several notices emitted in one tick cannot collide at the uniqueness invariant." `lat.md/invariants.md#Invariant hub` (line 11) states the hub enforces "uniqueness across the twelve id collections plus bound machine and operator" before delegating. `lat.md/state-seams.md#Catalog references` (line 35) calls `assertNoCatalogReferences` "the reachability guard that rejects state pointing into catalog data." `lat.md/agent-readiness.md#V3 findings remediation` (line 65) records that "duplicate notice ids are deduplicated" after the V3 sweep, while line 41 records the original V3 defect class: `array.length + 1` id collisions after sell/re-buy pivots.

## What works

- The prefix table is a closed, typed enumeration: `src/farmbench/core/ids.ts#ID_PREFIXES:3-16` covers field, machine, implement, worker, herd, lot, bin, parcel, contract, workOrder, policy and document, with branded id types (`ids.ts:21-70`).
- `uniqueNoticeId` is genuinely live: `src/farmbench/core/ids.ts#uniqueNoticeId:128-133` has ~25 import/call sites across `engine/` and `tools/` (e.g. `engine/effects` consumers, `engine/livestock.ts:433,524`, `tools/registry/inputs.ts:269`, `tools/registry/finance.ts:2021`). It is not a published-but-dead helper.
- The invariant hub has a single entry point: `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149` calls `assertUniqueIds(state)` at line 94, before the ~40 domain checks.

## What is broken or missing for an AI agent

- **The canonical scheme is not used to mint ids.** Repo-wide grep of `createId|parseId|idSequence` outside `core/ids.ts` returns only `tests/unit/core/ids.test.ts` and a re-export in `src/farmbench/public/core.ts`. There is no production caller: the documented prefix/create/parse/sequence contract is decorative.
- **Minted ids are not canonical.** `bun …/idformat.ts`: `createId('machine',11)` returns `M-011`, but `buy_machine` mints `M-11`; `parseId('machine','M-11')` throws `Expected a machine ID in M-### format`. Any canonical parse/sequence consumer would fail on a real purchased machine id.
- **Collection-count drift.** `assertUniqueIds` (`invariants.ts:789-844`) checks 13 collections (parcel, machine, term loan, structure, lot, herd, apiary, event, obligation, notice, scheduled, work order, field) plus bound machine/operator, not the doc's "twelve id collections."
- **The catalog-reference guard is dead in production.** `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45` is referenced only by `tests/property/engine/state-canonical.test.ts:134,142`; the invariant hub never calls it. The doc's "reachability guard" is unenforced at runtime.

## Fix

1. Route every minting site through a single allocator built on `createId`/`uniqueId` with a persistent monotonic sequence, so ids are lifetime-unique and canonical (`M-011`, not `M-11`).
2. Register that allocator in state and add a regression probe that a buy→sell→buy cycle never reissues an id.
3. Call `assertNoCatalogReferences` from `assertStateInvariants` (or document an explicit exemption), and reconcile the doc's "twelve collections" with the 13 actually checked.

## Evidence citations

`src/farmbench/core/ids.ts#ID_PREFIXES:3-16`, `#createId:73-81`, `#parseId:89-104`, `#idSequence:107-110`, `#uniqueNoticeId:128-133`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149`, `#assertUniqueIds:789-844`; `src/farmbench/engine/state/catalog-reference.ts#assertNoCatalogReferences:45`; repo-wide grep for the three canonical helpers; `--seed 1` probe `idformat.ts`.
