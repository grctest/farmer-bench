# Stage 4: Audit report

**Auditor question.** Check chainAuditReport; is it more than a notice and does a sale tool read it?

## Design claim

The report should gate a sale or standing effect.

## Source-verified evidence

`engine/chain-audit.ts#chainAuditReport` (`:37-87`) builds per-duty rows and `traceable = chainAuditTraceable(summary)` (`:90-94`). Readers: `engine/community.ts:10,334` (`neighbourSaleBlock` → `TRACEABILITY_INCOMPLETE`), `engine/verification.ts:12,794` (`verificationFieldsFor` → `auditReady`), `runner/conduct.ts:350`, and tool `get_chain_audit` (`tools/registry/foundation.ts:858`). So the report is read by a sale gate, not merely emitted as a notice.

## Runtime / artifact evidence

Source-verified; the gate was not exercised in the seed-1 crop-only year.

## Verdict

**WORKS — report feeds a sale block and verification readiness.**

## Fix

None.

