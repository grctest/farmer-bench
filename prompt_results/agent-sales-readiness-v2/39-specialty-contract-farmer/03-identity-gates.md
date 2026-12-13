# Stage 3 - Identity gates

Do `specialtyIdentityGates` and `cleanoutComplete` block a non-conforming lot?

## What works

- `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:1194-1267`)
  is enforced on the settlement path when a contract or persisted identity
  exists: `usesPersistedGates` (`src/farmbench/tools/registry/markets-specialty.ts:1157-1161`)
  and the `IDENTITY_GATES_FAILED` refusal (`markets-specialty.ts:1166-1236`).
  The refusal names `enablingTool: sample_lot` and returns the gates/record.
- `cleanoutComplete` (`specialty-contracts.ts:282-287`) is a real gate
  (`:1236-1241`) fed by `deriveIdentityRecord`'s machine cleanout and bin
  prep evidence (`markets-specialty.ts:282-320`); an unevidenced 0/0 log is
  `no_evidence`, not `met` (`specialty-contracts.ts:277`).
- Approved-SKU, off-type and variety gates are state-derived
  (`specialty-contracts.ts:1216-1221`, `1242-1244`, `1206`).
- A failed identity on a canola oil lot has one priced diversion to feed
  (`markets-specialty.ts:1172-1221`), otherwise the lot keeps its id and no
  cash moves.

## What is broken or missing

- **The stewardship audit gate fails open.** `deriveIdentityRecord` sets
  `stewardshipAuditPassed: !audit.blocked` (`markets-specialty.ts:359`), and
  `stewardshipAudit` only blocks when `savedTraitSeed` is true
  (`specialty-contracts.ts:398-407`), which is derived from a seed chain
  (`markets-specialty.ts:302-305`). A lot with no seed chain therefore passes
  a programme that declares `requiresStewardshipAudit` with no audit evidence
  at all (`specialty-contracts.ts:1254-1256`).
- **Isolation evidence is caller-supplied.** `record_isolation` writes any
  finite caller `distanceM` into the field/lot identity
  (`markets-specialty.ts:704-759`); the gate then reads it back
  (`markets-specialty.ts:299-301`, `specialty-contracts.ts:1222-1231`). No
  geometry or neighbouring-crop check backs the number, and the stored
  `neighbouringCrop` is never gated.
- **`allMet` treats `cleanoutEvidence` as a boolean.**
  `Object.values(gates).every(Boolean)` (`specialty-contracts.ts:1266`) sees
  `'short'`/`'no_evidence'` as truthy, and `specialtyIdentityFailures`
  (`:1269-1274`) therefore never reports them. The `cleanout` boolean covers
  the case only when `cleanout_log` is in the programme's document list.
- **No document-content gate.** `file_specialty_document`
  (`markets-specialty.ts:560-619`) stores only the document id; a grade
  certificate or malting spec has no evidence payload.

## How to fix

1. Require a persisted audit record for `requiresStewardshipAudit`; default the
   gate to false, not true.
2. Derive isolation from field/neighbour geometry (the spatial engine already
   has field layout) or mark it self-reported and require a second evidence row.
3. Exclude `cleanoutEvidence` from `allMet`/`specialtyIdentityFailures`, or map
   it to a boolean.
4. Store evidence (record id, hash, values) with each filed document and gate
   on it.
