# Stage 5 - Task assignment, review and delegation of trades

Stage verdict: **Fully functional** technically (with the lend/borrow caveat in stage 9).

`trade_with_neighbour` validates the neighbour, kind, product and quantity before mutating; price and terms come from the handler; a rejected trade moves no inventory or cash; and the owner-led org tree governs committed actions.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Validation order | neighbour -> counterparty kind -> product -> quantity -> price -> funds/inventory (registry/community.ts:875-1010). |
| Handler prices | `neighbourPriceCents` (171-181); the caller cannot supply a price. |
| Rollback | Every rejection returns the unchanged `state` and a code. |
| Org authority | [[src/farmbench/engine/delegation.ts#ORG_OWNER_ID]] root (delegation.ts:40-70); donation requires explicit `actingAs` owner or supervisor (registry/community.ts:302-315). |
| Equipment transfer | `share_equipment`/`return_equipment` create a `CommunityEquipmentLoan` with a due day and an invariant (invariants-community.ts:138-190) - but see NF-02.

## Findings

- **NF-02 (Medium)** - lend/borrow is not a real machine transfer.
