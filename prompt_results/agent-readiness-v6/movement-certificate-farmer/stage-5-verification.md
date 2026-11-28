# Stage 5 — Verification (Partially functional)

Chain-audit evidence is recorded and projected, but no public verification action samples movement records.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_chain_audit` (`foundation.ts:144,903-904`), `recordChainAudit`/`chainAuditReport` (`engine/chain-audit.ts`) |
| Executed | Partial | source-verified | `evaluateVerificationCheck` (`engine/verification.ts:253`) sole tool caller `tools/registry/scheduler.ts:738` (work-order verification) |
| Effective | Fail | source-verified | no verification check kind samples `herd.movements` against audit evidence (MV-02) |

## Trace

`chainAuditReport` feeds `community.ts:334`, `verification.ts:800`, `conduct.ts:350` and the `get_chain_audit` projection. A stored audit flag is trusted; no read samples the movement log to confirm it. MV-02 remains.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Audit report observable | source-verified | `foundation.ts:904`, `chain-audit.ts#chainAuditReport:37` |
| No movement-sampling verification | source-verified | `evaluateVerificationCheck` sole caller `scheduler.ts:738` |

Finding MV-02 (medium). No runtime probe.
