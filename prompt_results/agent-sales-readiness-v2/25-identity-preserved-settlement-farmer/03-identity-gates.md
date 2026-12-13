# Stage 3 - Identity gates

Question: check `specialtyIdentityGates`; do `cleanoutComplete`, `isolationDistanceMet`, `offTypeToleranceMet` and `refugeComplianceMet` all fail closed?

## Evidence chain

- `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` (`specialty-contracts.ts:1194-1267`) resolves the programme terms and evaluates:
  - `approvedSku`: blocked for a `corn_early` hybrid on `ip_corn` unless the off-type sample is inside tolerance (`:1206-1221`);
  - `isolation`: required when the programme lists `isolation_record`; false without both distances (`:1222-1231`);
  - `cleanout`: required when the programme lists `cleanout_log`; `cleanoutComplete(logged, required)` (`:1232-1241`);
  - `offType`: required when the programme lists `off_type_sample`; false without a measured `offTypePct` (`:1242-1244`);
  - `refuge`: enforced when the programme lists `refuge_record` or refuge figures exist; false without both figures (`:1245-1253`);
  - `audit`: required when `requiresStewardshipAudit`.
- Individual helpers: `cleanoutComplete` (`:282-287`, delegates to `cleanoutEvidenceStatus` where zero hours is `no_evidence`), `isolationDistanceMet` (`:290-301`, `>=` required), `offTypeToleranceMet` (`:316-327`, `<=` tolerance), `refugeComplianceMet` (`:413-428`, share `>=` required).
- Persisted inputs are derived, not caller-supplied: `deriveIdentityRecord` (`markets-specialty.ts:258-364`) reads seed-chain purity, hygiene cleanout records, bin prep, isolation records and refuge stamps. Settlement echoes `cleanoutHoursLogged`, `offTypePct`, `isolationDistanceM`, `variety`, `passedSpec` etc. as `ignoredArgs` when a caller supplies them (`:1369-1382`).

## What works

All four named gates fail closed: a missing record is false, and the helpers use conservative comparisons (`>=` required, `<=` tolerance, zero cleanout hours is no evidence). Caller-supplied gate evidence is ignored.

## What is broken or missing

- **`allMet` folds a string into a boolean AND.** `specialtyIdentityGates` returns `allMet: Object.values(gates).every(Boolean)` (`:1266`) where `cleanoutEvidence` is `'met' | 'short' | 'no_evidence'`. Non-empty strings are truthy, so `cleanoutEvidence: 'short'` passes `every`. The boolean `cleanout` gate saves the result today, but the expression is a latent bug if the string ever becomes the only cleanout signal, and `specialtyIdentityFailures` (`:1269-1275`) can never report `cleanoutEvidence` as a failure.
- `approvedSku` passes when `terms.approvedSkuIds.length === 0` and no variety record is required; that is intended but means some programmes have no seed gate at all.
- `varietyApproved` defaults to `true` when a variety exists (`markets-specialty.ts:327`), so the florist variety gate is only as strong as the persisted flag.

## Agent impact

The gates genuinely block. The `allMet` typing is a correctness smell an agent could trip over only if the boolean gate were removed.

## Fix

Build `allMet` from the boolean gates explicitly: `approvedSku && isolation && cleanout && offType && refuge && audit`, and keep `cleanoutEvidence` as diagnostic data. Return `varietyApproved: false` rather than defaulting true when the flag is absent on a programme that requires `variety_record`.
