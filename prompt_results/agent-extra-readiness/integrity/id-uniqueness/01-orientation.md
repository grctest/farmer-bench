# Stage 1 — Orientation

## Contract

Enumerate the id collections and the uniqueness promise (`lat.md/core-primitives.md#Identifiers`).

## Implementation and live-caller chain

`core/ids.ts:3-16` defines 12 branded prefixes (F,M,I,W,H,L,B,P,C,WO,POL,DOC). `assertUniqueIds` (`invariants.ts:1093-1173`) checks parcels, machines, term loans, structures, inventory, herds, apiary colonies, events, obligations, notices, scheduled items, work orders, fields, leases, leased parcel/field, labour workers and work-order bound machine/attachment/operator ids.

## Evidence

- **source-verified + committed-artifact:** `core/ids.ts` and `lat.md/core-primitives.md#Identifiers`.

## Verdict

**Works.** Every documented collection has a live per-collection uniqueness check.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
