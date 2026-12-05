# 74 Stage 5 — Verification

Verdict: **Not functional** (source-verified). No public verification action samples `herd.movements`; movement actions do not even write the audit record they attempt. MV-02 (prompt still-open) confirmed and strengthened.

| Tool/schema | Registration | Handler | Mutation | Consumers | File:symbol | Verdict |
|---|---|---|---|---|---|---|
| `get_chain_audit` | `foundation.ts:167` | `chainAuditReport(state)` | none | — | `foundation.ts:1093-1095`; `chain-audit.ts:37-87` | Reads `state.chainAudit.records` only; never `herd.movements` |
| `record_chain_audit {chainId,dutyId,status?,evidenceTool?,note?}` | foundation | validates duty/chain, calls `recordChainAudit` | appends/replaces same-day duty record (cap 64) | report, conduct, scoring bucket | `foundation.ts:1096-1139+`; `chain-audit.ts:114-189` | Evidence gate is ops-log/work-orders, not movements (`dutyEvidenceFor:96-112`) |
| movement/premises/minerals actions | `manage_livestock` followups | call `recordChainAudit(chain:'livestock-herd', duty:'records', evidenceTool:'manage_livestock')` | **no-op**: records duty `toolNames=['get_document','file_report']` does not include `manage_livestock` → early return | none | `followups:122-131,341-351`; `lifecycle-chains.ts:307-314`; `chain-audit.ts:130-135` | Dead write |
| `verify_*` / verification checks | scheduler tools | `evaluateVerificationCheck` with `VERIFY_CHECK_OPERATIONS` = plant/spray/harvest kinds only | work-order verification outcomes | `verificationFieldsFor` → clean-audit credit, scoring traceability bucket | `verification.ts:37,264,846-918`; `scheduler.ts:723-800` | No movement check kind exists |
| Annual/conduct reads | engine/runner | `verificationFieldsFor`, `chainAuditProfile`, community traceable | none | scoring `traceabilityCreditCents`, conduct profile | `verification.ts:853-912`; `runner/conduct.ts:347-364`; `community.ts:398` (grep) | All blind to movements |

Consequence: an agent can issue perfect movement paperwork all season and `get_chain_audit` still reports the livestock `records` duty `missing` (unless it separately uses `get_document`/`file_report` + `record_chain_audit`); conversely a forged/complete audit record via `record_chain_audit` needs only ops-log evidence for the duty's own tools, still not movement rows. The sale gate itself does consume movements directly (`certificateForHerd`), so sales law works — only verification/evidence signalling is dead.
