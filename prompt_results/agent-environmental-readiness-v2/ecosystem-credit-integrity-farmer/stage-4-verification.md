# Stage 4 — Verification

Are credits checked against practice? `verifyEcosystemCredits`, `verifyEcosystemCreditsForYear`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `verify_ecosystem_credits` |
| Reachable | Yes | advanced-systems |
| Executed | Yes | state-backed path called at `:1751` |
| Effective | Partial | evidence is a traceability proxy |
| Observable | Yes | `rejectionReason`, advisory flag |
| Settled | Yes | verified record carries quote |
| Repeatable | Yes | once per field-year |

## Trace

- Tool: `verify_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts:1708`), calling `verifyEcosystemCreditsFromState` (`:1751`).
- Handler: `verifyEcosystemCreditsFromState` (`src/farmbench/engine/ecosystem-markets.ts:498`) validates evidence (`ecosystemEvidenceValid`, `:200`), checks field/practice (`ecosystemFieldPracticeEligible`, `:242`), stacking conflict (`:287`), soil-test/imagery evidence kind (`:449`) and delegates to `verifyEcosystemCreditsForYear` (`:421`, `:548`).
- Evidence binding: `loggedActions` must be non-empty strings whose action+target match agent-filed operations-log rows (`:217`).
- Source symbols: `src/farmbench/engine/ecosystem-markets.ts:200`, `:421`, `:498`.
- Evidence class: source-verified.

## Notes

Verification is genuinely fail-closed (missing evidence rejects) and enumerates real fields. But the "practice" it confirms is a set of operation names in the log, not a measured outcome (e.g. soil-carbon change or water-quality sample). That is the core integrity caveat (Medium, FB55-M1).
