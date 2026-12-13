# Stage 1 - Orientation

Enumerate the twelve id collections plus machine and operator ids and the uniqueness promise for each.

## The documented scheme

`src/farmbench/core/ids.ts#ID_PREFIXES` (`ids.ts:6-19`) fixes twelve run-local prefixes: `F` field, `M` machine, `I` implement, `W` worker, `H` herd, `L` lot, `B` bin, `P` parcel, `C` contract, `WO` work order, `POL` policy, `DOC` document. `createId` zero-pads to at least three digits and `parseId` rejects non-canonical forms (`ids.ts:78-107`).

The documented promise (`lat.md/core-primitives.md#Identifiers`) is that ids are collision-free: `nextSequenceNumber` is said to take "one past the highest existing sequence rather than `length + 1`, so culling an entity and replacing it cannot mint a duplicate on the next tick", and `uniqueNoticeId` suffixes repeated notice bases.

## What the invariant actually enforces

`assertUniqueIds` (`invariants.ts:1261-1348`) checks, in order: parcels, machines, term loans, structures, inventory lots, herds, apiary colonies, events, obligations, notices, scheduled items, work orders (+ `workOrderIdSequence` high-water), fields, leases, leased parcels, leased fields, labour workers, bound machines, bound attachments, bound operators.

Compared with the documented twelve, it **adds** structures, events, obligations, notices, scheduled items, leases, workers and the bound-resource ids, and **omits** contracts (`C`), policies (`POL`), documents (`DOC`) and implements/attachments as entities. It also checks only within-list uniqueness - never cross-list collisions.

## Machine and operator ids

- Machines: `nextMachineId` scans live machines (`machinery.ts:291-298`).
- Operators: bound operator ids from work orders are checked (`invariants.ts:1347`); the worker list itself is checked at `:1341-1344`.

## Verdict

Orientation is functional: the scheme and the enforced set are discoverable, and the mismatch is recorded as `I-04`.
