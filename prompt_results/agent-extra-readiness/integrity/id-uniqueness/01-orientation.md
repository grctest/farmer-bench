# Stage 1 — Orientation

## Question

From the docs, what are the twelve id collections plus machine/operator ids and their uniqueness promise?

## Intended contract

`lat.md/core-primitives.md#Identifiers:9-16`: `ID_PREFIXES` fixes twelve run-local prefixes (`F, M, I, W, H, L, B, P, C, WO, POL, DOC`), `nextSequenceNumber` takes one past the highest used sequence rather than `length + 1` so cull-and-rebuy cannot mint a duplicate, and `uniqueNoticeId` suffixes repeated same-tick bases. `lat.md/invariants.md#Invariant hub:9-16`: the hub rejects duplicate ids at each validated tick.

## Evidence

- **Source-verified:** `src/farmbench/core/ids.ts#ID_PREFIXES:3-16`, `#nextSequenceNumber:117-131`, `#uniqueNoticeId:182-187`, `#uniquePrefixedId:190-200`.
- **Source-verified:** `state/invariants.ts#assertUniqueIds:1078-1158` checks parcels, machines, term loans, structures, inventory lots, herds, apiary colonies, events, obligations, notices, scheduled items, work orders, fields, leases (plus leased parcel/field), labour workers, bound machines, attachments and operators; insurance policies are delegated via `assertInsuranceState` (`invariants-insurance.ts:15-25`). DOC ids have no state collection, so no sweep is required.

## Verdict

**Docs and hub scope align.** No finding at this stage.
