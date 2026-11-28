# Stage 3 — Evidence authority

Verifies verification reads persisted evidence and rejects hand-built flags.

| Claim | Evidence | Class |
|---|---|---|
| Live verification tool | `tools/registry/advanced-systems.ts#verify_ecosystem_credits` (handler `:1530-1590`) | source-verified |
| State-backed verifier | `verifyEcosystemCreditsFromState:336-388` → `ecosystemEvidenceValid:174-200` checks real field, acres, agent-filed operations matching practice | source-verified |
| Caller `practiceVerified` ignored | verifier input has no `practiceVerified`; registry handler does not forward it | source-verified |
| Caller `loggedActions` cannot forge | each action must appear in `state.extendedSystems.operationsLog` with `filedByAgent` and matching `targetId` (`:191-199`) | source-verified |
| Once per year | `verifyEcosystemCreditsForYear:300-329` returns unchanged record if `lastVerificationYearIndex === yearIndex` | source-verified |

**Trace:** `verify_ecosystem_credits` → `verifyEcosystemCreditsFromState` → field/ops evidence → credits + `settlementQuoteCents`. Rejected records set `status:'rejected', creditsIssued:0`.
**Verdict:** PASS.
