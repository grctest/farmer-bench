# Stage 5 — Verification

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do movement actions write chain-audit evidence consumed by `get_chain_audit`, annual audits and conduct scoring, and does any public verification action sample movement records rather than trusting a stored flag?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/chain-audit.ts#recordChainAudit` (117), `#chainAuditReport` (41); `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#VERIFY_CHECK_OPERATIONS` |
| Public tools | `get_chain_audit`, `get_verification_status` (`recordsToolEntries`), field verification tools |
| Evidence source | chain audit rows are recorded from operations, not re-derived from `herd.movements`; verification check kinds cover `plant`/`spray`/`harvest` operations (`dig_check`, `stand_count`, `coverage_check`, `spray_card`, `loss_check`, `bin_probe`), plus standalone audits |
| Movement sampling | **none** - no check reads `herd.movements` and compares it with `chainAuditReport`
| Persisted state | chain audit rows, verification outcomes
| Ledger/NAV | clean-audit credit at most 5,000 cents
| Invariant | operations-log and chain-audit state
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective **partial**; Observable pass; Settled pass; Repeatable pass.

## Gap (MV-2)
Movement evidence is stored and readable but not independently verified against the audit report; a documented move cannot be proven to have been sampled.
