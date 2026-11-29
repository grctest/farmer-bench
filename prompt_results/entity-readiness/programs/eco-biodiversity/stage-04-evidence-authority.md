# Stage 4 — Evidence authority (`eco-biodiversity`)

**Bottom line: PARTIAL (EB-03).**

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | PASS | `verify_ecosystem_credits` (`advanced-systems.ts:1667-1687`) schema exposes `recordId`, `fieldId`, `loggedActions`, `practice`; no `practiceVerified`. |
| Reachable | PASS | Resolves record and catalog program (`:1690-1706`). |
| Executed | PASS | Calls `verifyEcosystemCreditsFromState` (`:1713-1721`), which requires field-backed operations-log evidence (`ecosystem-markets.ts:174-200,349-370`). |
| Effective | PARTIAL | `program.measurement === 'remote_sensing'` only supplies a 5% uncertainty default (`:371-373`); no imagery/remote-sensing record is read (EB-03). |
| Observable | PASS | `accepted`, `reasons`, verified/rejected record returned. |
| Settled | PASS | Verification stamps one year of credits (`ecosystem-markets.ts:306-328`). |
| Repeatable | PASS by source | One verification per crop year (`:306-308`). |

**Now-fixed.** Hand-built flags cannot self-attest verification. **Residual EB-03:** the documented third-party remote-sensing evidence source is not simulated; a filed `plant` action suffices.

Runtime **not re-probed**.
