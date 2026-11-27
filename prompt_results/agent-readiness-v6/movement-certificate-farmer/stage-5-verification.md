# Stage 5 — Verification (partially functional)

Movement actions write chain-audit evidence consumed by `get_chain_audit`, community standing and conduct scoring; no public verification action samples the movement records themselves.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_chain_audit` (`tools/registry/foundation.ts:858`) |
| Reachable | Pass | source-verified | read-only/all-phase |
| Executed | Pass | source-verified | `recordChainAudit` (`engine/chain-audit.ts:115`) called by `manageLivestockFollowups` (`registry-livestock-followups.ts:118,326,434,709,766,815,872`) |
| Effective | Pass | source-verified | `chainAuditReport` consumed by `engine/community.ts:334`, `engine/verification.ts:794`, `runner/conduct.ts:350` |
| Observable | Pass | source-verified | report surfaced by the tool |
| Settled | Pass | source-verified | evidence persisted on state |
| Repeatable | Fail | source-verified | `evaluateVerificationCheck` (`engine/verification.ts:251`) has one caller, `tools/registry/scheduler.ts:731`, which grades work orders (machine/operator/evidence) and never samples movements |

## Trace

`recordChainAudit` stamps `evidenceTool:'manage_livestock'` and a duty/status note; `chainAuditReport(state).traceable` feeds community standing and conduct scoring. **No verification action samples the movement ledger** — the scheduler's `evaluateVerificationCheck` grades field work orders. So a stored chain-audit flag is trusted rather than re-sampled by a public verifier.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Audit evidence has live consumers | source-verified | `community.ts:334`, `verification.ts:794`, `conduct.ts:350` |
| No movement-sampling verifier | source-verified | `evaluateVerificationCheck` caller search: only `scheduler.ts:731` |

Finding: MV-02. No runtime probe.
