# 02 — Evidence authority

Stage question: does `ecosystemEvidenceValid` reject hand-built
`practiceVerified`/`loggedActions` flags and stale dated records?
**Hand-built evidence is rejected on the live tool path; stale ops-log
evidence is not (F101-02, Medium).**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Live verify tool | `verify_ecosystem_credits` (`advanced-systems.ts:1689-1769`) builds evidence from caller `fieldId`/`loggedActions`/`practice`, then calls `verifyEcosystemCreditsFromState(state, …)` (`:1735-1743`) | source-verified |
| State binding | `ecosystemEvidenceValid(evidence, record, state)`: shaped check, real field, `record.acres ≤ field.acres`, and every claimed action must match an ops-log row with `filedByAgent && action && targetId===fieldId` (`ecosystem-markets.ts:200-226`) | source-verified |
| Practice evidence | `verifyEcosystemCreditsFromState` additionally requires `ecosystemFieldPracticeEligible` (required actions subset of state ops-log) (`:518-532`) | source-verified |
| Soil-test programmes | Water-quality (`measurement:'soil_test'`) requires a current-year filed soil test via `filedSoilTestForYear` (`:331-342,449-461`); committed test covers missing vs filed (`ecosystem-evidence.test.ts:136-192`) | source-verified + committed-artifact |
| Remote sensing | Biodiversity without fresh imagery is advisory: 5% uncertainty + `measurementAdvisory` flag (`:462-465,471-485`); committed test (`ecosystem-evidence.test.ts:194-248`) | source-verified + committed-artifact |
| Latent helper | Bare `verifyEcosystemCredits` accepts `practiceVerified:true` with `evidence===undefined` (`:368-377`), and `verifyEcosystemCreditsForYear` calls `ecosystemEvidenceValid` **without** state (`:424`). Only internal/scripted callers use these today (grep-verified: scripted driver `scripted.ts:1082`) | source-verified |

## The staleness gap (F101-02)

Neither `ecosystemEvidenceValid`'s ops-log match (`:217-225`) nor
`evaluatePracticeEvidence` (`verification.ts:611-616`) filters by
`entry.yearIndex`/day, although ops-log rows carry them (see committed test
fixture, `ecosystem-evidence.test.ts:36-45`). A `plant`/`fertilize` filed last
crop year on the same field substantiates this year's claim. The soil-test and
imagery branches *are* current-year (`:337-355`) — the operations-log branch
is the odd one out. Prompt stage 2 ("stale dated records" rejected) fails
here.

## Trace

Caller claim → shaped check → state field/acres check → ops-log row match →
required-action subset → programme evidence-kind check (soil test / imagery /
advisory) → one-year credit issuance. Rejections mutate only the record
(`status:'rejected'`, `rejectionReason`) and return `REJECTED` with reasons;
no cash moves. Registry fee paid at enrollment is **not** refunded on
rejection (see F101-03).
