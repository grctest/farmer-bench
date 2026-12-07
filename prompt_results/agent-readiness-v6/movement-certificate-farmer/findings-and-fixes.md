# Findings and fixes - movement-certificate farmer

Ranked by severity. No source, test, catalog, config or lat.md file was modified.

---

## MV-02 - Medium - no verification action samples movement records

- **Severity:** Medium (partial mechanic / hidden trust).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/chain-audit.ts#chainAuditReport` (`:41-91`), `#dutyEvidenceFor` (`:101-114`), `#recordChainAudit` (`:117-146`); `src/farmbench/engine/verification.ts#verificationFieldsFor` (`:846-913`); `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` `get_chain_audit` (`:1107`).
- **Why:** `get_chain_audit` returns `chainAuditReport(state)`, which reads only `state.chainAudit.records` and lifecycle duty definitions. Neither it nor `verificationFieldsFor` reads `herd.movements`. `dutyEvidenceFor` recognises only completed **work orders**, so a `movement` action that calls `recordChainAudit(..., status:'complete')` can be stored as `missing` unless a matching work order exists. The audit therefore cannot corroborate a movement certificate against the movement ledger.
- **Exact fix:** in `chainAuditReport` (or a dedicated verification action), cross-check each `records` duty row against `herd.movements` certificate ids and kinds; extend `dutyEvidenceFor` to accept a persisted movement row with a matching certificate for the records duty. Report a `missing_record:<movementId>` reason when a claimed movement has no ledger row.
- **Positive regression:** a herd with a recorded movement and matching certificate shows the records duty `complete` in `get_chain_audit`.
- **Negative regression:** a chain-audit "records complete" claim with no corresponding `herd.movements` row is downgraded to `missing` and does not raise `auditReady`.

---

## MV-04 - Low - movement symbols cited under the wrong file

- **Severity:** Low (documentation drift).
- **Evidence class:** source-verified.
- **File/symbol:** the prompt's section 4 cites `appendHerdMovement`, `HERD_MOVEMENT_CAP`, `movementPage`, `issueMovementCertificate`, `certificateForHerd` under `src/farmbench/engine/livestock-sale-gate.ts`; they live in `src/farmbench/engine/livestock-movements.ts` (`:54,124,253,392,423`).
- **Why:** a cited file/symbol is missing at the named location. The current owner is `livestock-movements.ts`.
- **Exact fix:** update the reference to `livestock-movements.ts` (maintainer; lat.md/prompt not editable here).
- **Positive regression:** the reference resolves.
- **Negative regression:** n/a - documentation only.

## Resolved carryovers (do not re-report as open)

- MV-01: `MOVEMENT_RECORD_CAP` in `livestock-cohorts.ts:74` now re-exports `HERD_MOVEMENT_CAP` - one authority.
- MV-03: the implementation note records the single `IGNORED_MOVEMENT_CLEAR_FLAGS`/`ignoredMovementArgs` path and the follow-up `certificateId` handling as resolved/refuted; re-checked only at the note's claim, not re-litigated.
