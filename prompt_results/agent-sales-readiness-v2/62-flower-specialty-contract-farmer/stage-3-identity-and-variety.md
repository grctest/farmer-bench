# Stage 3 - Identity and variety

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `markets-specialty.ts#deriveIdentityRecord` (258-364), `specialty-contracts.ts#specialtyIdentityGates` (1190), `#specialtyIdentityFailures` (1265), `#floristVarietyRecordMet` (1121), `#SpecialtyIdentityRecord` (1152), caller-mark list (`markets-specialty.ts:1364-1378`).

## What works

- Identity is rebuilt from state: seed chain, field, persisted lot/field `specialtyIdentity`, sprayer hygiene cleanout stamps, bin prep stamps, seed purity and refuge records. A caller `variety`, `varietyApproved`, `offTypePct`, `isolationDistanceM`, `cleanoutHoursLogged/Required`, `passedSpec` or `grade` is added to `ignoredArgs`, never read.
- `specialtyIdentityGates` waives gates whose document is not in the programme, fails closed when a document is required but evidence is missing, and returns per-gate booleans plus `allMet`. A failed gate returns `IDENTITY_GATES_FAILED` with the failed names and enabling tool, paying nothing.
- For the florist programme, the `variety_record` document activates `floristVarietyRecordMet`, and a cull grade is refused earlier (`UNACCEPTED_GRADE`).

## What is broken

`variety` falls back to `chain.seedLot?.productId` when no persisted variety exists, which is a seed SKU rather than a named flower variety; and `varietyApproved` defaults to true. The gate is state-derived but weak evidence for "named variety".

## Fix

Require a persisted variety record for the florist programme (no SKU fallback) and default `varietyApproved` to false when unrecorded.
