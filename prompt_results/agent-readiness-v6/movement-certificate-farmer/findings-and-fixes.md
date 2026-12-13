# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity per the prompt rubric.

## F1 - Critical - Movement ledger can persist 257 rows against a 256-row invariant

- Evidence: `src/farmbench/engine/livestock-movements.ts#appendHerdMovement` (lines 161-177): `movements = rows.slice(-HERD_MOVEMENT_CAP)`; when the earliest purchase row was trimmed it is prepended and the array is sliced to `-(HERD_MOVEMENT_CAP + 1)`, i.e. 257. `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (line 154) throws `TypeError` when `movements.length > 256`.
- Impact: after 256 later movements on a purchased herd, the night invariant fails with a harness-class error (state corruption path).
- Fix: remove the purchase-row pinning (the certificate is already persisted in `purchaseOnFile`) or re-slice to exactly `HERD_MOVEMENT_CAP` after prepending.
- Positive regression: a purchased herd with 300 later movements keeps <= 256 rows, `assertLivestock` passes, and `certificateForHerd` still resolves the purchase certificate.
- Negative regression: a movements array of 257 injected rows still fails the invariant.

## F2 - Low - Movement cap literal duplicated

- Evidence: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP` = 256 with a "mirrors" comment; the authority is `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
- Fix: re-export `HERD_MOVEMENT_CAP as MOVEMENT_RECORD_CAP`.
- Positive regression: changing `HERD_MOVEMENT_CAP` changes both consumers.
- Negative regression: none (refactor).

## F3 - Medium - Prior MV-02 confirmed: no public verification samples movements

- Evidence: `src/farmbench/engine/chain-audit.ts#dutyEvidenceFor` checks completed work orders; `#chainAuditReport` reads stored records; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` registers `get_chain_audit` (read) and `record_chain_audit` (write); `src/farmbench/engine/verification.ts#evaluateVerificationCheck` is used by the scheduler for task verification.
- Impact: movement documentation is never independently checked against the audit's evidence; a stored flag is trusted.
- Fix: cross-check movement rows for movement-related duties in `chainAuditReport` (or add a verification action) and mark disagreements `unverified`.
- Positive regression: a recorded certificate missing from `herd.movements` reports `unverified`.
- Negative regression: consistent evidence keeps `complete` and the conduct score unchanged.

## F4 - Low - Certificate high-water depends on retained rows

- Evidence: `src/farmbench/engine/livestock-movements.ts#movementCertificateId` derives the next id from retained `herd.movements` only. Today the newest rows are always retained, so ids stay unique; if F1's trimming policy changes to drop newer rows or reset the ledger, ids could repeat.
- Fix: persist a herd certificate high-water mark (like the apiary colony high-water mark) and mint from it.
- Positive regression: ids stay monotone after a ledger reset.
- Negative regression: no duplicate certificate id in the invariant.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| MV-01 | Two movement caps | Nominally resolved; literal duplication remains (F2). |
| MV-02 | No public verification samples movements | Confirmed open (F3). |
| MV-03 | Split ignored movement flags | Resolved (`IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs`, `certificateId` echoed). |
