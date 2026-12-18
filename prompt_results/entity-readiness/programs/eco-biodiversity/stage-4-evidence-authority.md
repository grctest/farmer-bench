# Stage 4: Evidence authority

Verdict: **Partially functional** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | `verify_ecosystem_credits` (domain `ecosystem_markets`, action `verify`, phase `*`, order 124) with closed schema `recordId`, `fieldId`, `field_id`, `loggedActions`, `practice` | `advanced-systems.ts:2195-2215`, `:3098` | source-verified |
| Reachable | Unknown record/program → `UNKNOWN_RECORD`/`UNKNOWN_PROGRAM`; CRP conflict → `PROGRAM_CONFLICT`; record status in {enrolled, pending, verified} required | `advanced-systems.ts:2218-2252`; `ecosystem-markets.ts:646-656` | source-verified |
| Executed | Handler calls `verifyEcosystemCreditsFromState(state, …)`; `practiceVerified` is hard-coded `true` and is **not** a caller argument; `loggedActions` must match retained agent-filed operations-log rows on the field | `advanced-systems.ts:2253-2266`; `ecosystem-markets.ts:237-263`, `:657-671`, `:716-725` | source-verified |
| Effective | **Partial:** evidence is state-bound and one year of credits is issued, but `remote_sensing` evidence is advisory only — missing current-year fresh imagery sets `measurementAdvisory` and a 5-point uncertainty floor and still verifies | `ecosystem-markets.ts:595-609`, `:733-743`; `verification.ts:599-626` | source-verified — F-03 |
| Observable and recoverable | `reasons` (`invalid_evidence`, `PROGRAM_CONFLICT`, `FIELD_YEAR_SETTLED`, `measurement_advisory`, `already_verified_this_year`, `missing_soil_test`) and `accepted` are returned; no cash moves on rejection | `advanced-systems.ts:2280-2289`; `ecosystem-markets.ts:651-743` | source-verified |
| Settled and durable | Verification writes `status`, `creditsIssued`, `creditUnit`, `measurementUncertaintyPct`, `settlementQuoteCents`, `lastVerificationYearIndex/Day`; once per crop year via `lastVerificationYearIndex === yearIndex` | `ecosystem-markets.ts:602-625`, `:599-601` | source-verified |
| Repeatable and economical | Re-verifying in the same year returns the unchanged record; a settled field-year is refused via `hasLedgerOnceKey` | `ecosystem-markets.ts:599-601`, `:704-715` | source-verified |

## Complete trace

- **Public tool / action:** `verify_ecosystem_credits` → `verifyEcosystemCreditsFromState` → `verifyEcosystemCreditsForYear` → `verifyEcosystemCredits`.
- **Exact schema:** closed `inputSchema` with `additionalProperties: false` and `required: ['recordId']` (`advanced-systems.ts:2204-2215`). Provider export uses the hand-written schema unchanged (`registry.ts:1178-1186`), so a caller cannot submit `practiceVerified` or `measurementUncertaintyPct` here; the generated key table lists them but is not the authority for this tool.
- **Registration / availability:** single entry `verifyEcosystemTool` (`advanced-systems.ts:3098`); `TOOL_BY_NAME` duplicate guard (`registry.ts:908-917`); `isAgentAdmitted`/`providerVisibleTools`; phase `*` in all five windows.
- **Handler → engine mutation:** `ecosystemEvidenceValid` requires non-empty `fieldId`, non-empty `loggedActions` each matching a filed ops-log row with `filedByAgent` and `targetId === fieldId`, and `evidence.practice === record.practice` (`:237-263`); `ecosystemFieldPracticeEligible` requires the catalog actions `['plant','terminate']` filed on that field via `evaluatePracticeEvidence` (`:278-312`; `catalog/ecosystem-markets.ts:25`; `verification.ts:599-626`); stacking/CRP/once-key guards at `:679-715`.
- **Scheduler / Night caller:** verification is synchronous; no scheduler order is created for remote sensing or soil-test evidence — the imagery/soil-test records are read from `state.extendedSystems` (`:368-393`).
- **Persisted state / invariants:** record fields listed above; `assertEcosystemRecord` validates optional uncertainty, advisory flag, verification dates, settled-year/day pairing (`invariants-advanced-systems.ts:1038-1094`).
- **Observation / alert:** `get_ecosystem_markets` shows verified records and `pendingClawbackCents` (`advanced-systems.ts:307-350`); no dedicated imagery-missing alert exists — `measurement_advisory` only appears in the verify result.
- **Ledger / NAV settlement:** no cash at verification; `settlementQuoteCents = ecosystemCreditPaymentCents(program, creditsIssued)` (`:621-624`) is the quote later consumed by settle and NAV.
- **Evidence class:** source-verified.

## Findings

- **F-03 (High):** for `eco-biodiversity` the catalog measurement is `remote_sensing`, but `ecosystemEvidenceKind` selecting `remote_sensing` (`:360-366`) only drives an *advisory* branch: `verifyEcosystemCreditsForYear` computes `advisory` when no current-year unexpired imagery order exists (`:595-598`) and still returns a verified record with `measurementAdvisory: true` and uncertainty floored at 5 (`:604-625`); `verifyEcosystemCreditsFromState` accepts it (`:733-743`). A biodiversity claim can therefore be verified with no remote-sensing evidence at all — the program's declared measurement method is not a gate.
- **F-05 (Medium):** `enroll_ecosystem_market` reads caller `measurementUncertaintyPct` with un-clamped `numberArg` (`advanced-systems.ts:2117-2125`) and passes it into the record; the season tool clamps it to [0,100] but still lets the caller choose it (`programs.ts:1636-1642`, `clampEcosystemPercentage` at `:469-472`). Verification reuses `record.measurementUncertaintyPct` (`:604-609`, `:721`), so a caller-declared 0 removes the uncertainty haircut on an estimate/low-provenance program.
- **F-10 (Low):** `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS.habitat_strip = ['plant','terminate']` (`catalog/ecosystem-markets.ts:25`) forces a filed `terminate` action on the field to verify a standing five-year habitat strip, which is semantically at odds with permanence.

Resolved here (not open): hand-built `practiceVerified`/`loggedActions` flags and caller prices are rejected (see README "Resolved since prior audit"); cancelled/expired/rejected records are gated out (`ecosystem-markets.ts:646-656`).

Fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
