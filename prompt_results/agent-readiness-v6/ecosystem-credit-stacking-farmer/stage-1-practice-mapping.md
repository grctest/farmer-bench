# Stage 1 - Practice mapping

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | three programs in `catalog/data/ecosystem-markets/programs.json` | source-verified |
| Reachable | Pass | `ecosystemPracticeEligible` checks program practice and eligible crops (`ecosystem-markets.ts:107-118`) | source-verified |
| Executed | Pass | enrolment validates eligibility (`ecosystem-markets.ts:155-159`) | source-verified |
| Effective | Pass | cover_crop -> `['plant']`, nutrient_management -> `['fertilize']`, habitat_strip -> `['plant','terminate']` (`catalog/ecosystem-markets.ts:20-26`) | source-verified |
| Observable/recoverable | Pass | `FIELD_PRACTICE_INELIGIBLE` with reasons | source-verified |
| Settled/durable | N/A | mapping is stateless | - |
| Repeatable | Pass | pure mapping | source-verified |

## Trace

- **Tool/schema:** `enroll_ecosystem_market`, `enroll_ecosystem_market_season`.
- **Registration/availability:** `advancedSystemsToolEntries`, `programsToolEntries`.
- **Handler:** enrolment entries.
- **Engine mutation:** each program carries its own `practice`; `requiredActionsForPractice` resolves per practice (`ecosystem-markets.ts:229-239`).
- **Scheduler/Night:** none.
- **Persisted state/invariants:** record `practice`, `programId`.
- **Observation/alert:** rejection reasons.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible`, `#requiredActionsForPractice`; `src/farmbench/catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`.
- **Evidence class:** source-verified.

The three programs map to three distinct practices (`cover_crop`, `nutrient_management`, `habitat_strip`), and their required actions are now distinct. Prior F101-01 is resolved; one filed action can no longer substantiate all three claims. Fully functional.
