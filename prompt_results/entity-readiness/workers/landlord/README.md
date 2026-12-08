# Landlord stakeholder audit index

**Entity:** the landlord counterparty behind leased land (reputation key `landlord`, named lessor
`landlord-hansen`, negotiation profile `neg-landlord-standard`).
**Overall verdict:** Partially functional -> Partially functional (unchanged by the enhancement pass).
**Technical support:** Partially functional. The reputation key, the named lessor, the negotiation
profile with the exact documented parameters, the lease engine with rent forms and rent settlement
all exist. The prompt's central premise that **no named landlord ID exists is false**: the source
ships `NAMED_LANDLORD_ID = 'landlord-hansen'` and a catalog row for it. Lease-form differentiation
and grazing behaviour were not fully traced.
**Economic result:** Not verifiable from source alone. No fixed-seed 365-day run was performed
(runtime not re-probed).

**Evidence setup:** seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. No dispatcher probe was authorized.

**Enhancement pass:** 2 confirmed / 1 corrected / 0 invalidated / 1 new. LL-03 was corrected after
tracing the grazing lease (`lease_pasture`, `src/farmbench/tools/registry/leases.ts:1195-1384`);
NEW-01 (Medium) records that the renewal standing delta is fed a cash-solvency proxy rather than
rent-payment conduct (`src/farmbench/engine/lease-engine.ts:1424-1429`) - the same shared defect as
`landlord-hansen` NEW-01, which is the canonical entry.

## Files
- [stage-identity-and-reachability.md](stage-identity-and-reachability.md) — stage 1
- [stage-relations-and-negotiation.md](stage-relations-and-negotiation.md) — stages 2, 3, 4
- [stage-assignment-and-settlement.md](stage-assignment-and-settlement.md) — stages 5, 6
- [stage-compliance-and-performance.md](stage-compliance-and-performance.md) — stages 7, 8
- [stage-lease-forms-and-land.md](stage-lease-forms-and-land.md) — stages 9, 10
- [stage-failures-economics-deadlines-continuity.md](stage-failures-economics-deadlines-continuity.md) — stages 11, 12, 13, 14
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
