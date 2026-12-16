# Stage 4 — Caller marks

Question: does `deriveIdentityRecord` rebuild identity from state, ignoring caller-supplied flags?

## What works

- **source-verified** `deriveIdentityRecord` (`markets-specialty.ts:258-360`) reads only persisted state: the seed chain from work orders, the field's specialty identity, sprayer hygiene cleanouts, bin prep, lot storage structure, seed-lot purity, refuge acres and the stewardship audit. A caller `variety` is explicitly not read (`:308-312`).
- **source-verified** At settlement, caller keys `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `grade`, `variety`, `varietyApproved` are appended to `ignoredArgs` when supplied (`markets-specialty.ts:1364-1377`).
- **source-verified** `sample_lot` derives identity itself and persists it; it accepts only `lotId`, `contractId`, `programmeId`/`contractKind` as selectors (`:634-692`).
- **source-verified** The settlement result echoes `ignoredArgs` so the agent can see its marks were dropped.

## What is broken

- **source-verified** `record_isolation` is the one identity writer that stores a caller number unchanged (`distanceM` >= 0, `market-specialty.ts:704-746`); the derived record then trusts it. So caller marks are ignored everywhere except isolation evidence.
- **source-verified** `varietyApproved` defaults to true in the derived record (`:327`) and `floristVarietyRecordMet` accepts any non-empty variety when it is absent (`specialty-contracts.ts:1120-1130`), so the variety gate is weaker than the SKU gate.

Fix: derive isolation from field geometry (or an inspection work order), and require a persisted variety-approval record for florist programmes.
