# Verification

Audit date: 2026-12-29. Method: static source tracing from the current tree.
Evidence class for all checks: **source-verified**.

## Scope and guards

- No `bun test`, full check chain or live model provider was run.
- No fixed-seed dispatcher probe was executed; runtime behaviour is marked
  **not re-probed**.
- Fixed configuration recorded for any future probe:
  seed `fixed-eco-water-quality-audit`, ruleset `realism_v1`, opening scenario
  `crops-only-year`, horizon 365 days.
- No source, test, catalog, config or `lat.md/` file was modified.

## Anchor resolution

Every symbol cited by the prompt resolves in the current tree (file present,
exported, used beyond its declaration).

| Anchor | Resolved | Notes |
|---|---|---|
| `catalog/data/ecosystem-markets/programs.json` | yes | contains the `eco-water-quality` row |
| `engine/ecosystem-markets.ts#ecosystemPracticeEligible` | yes | called by `ecosystemEnrollmentRecord` |
| `engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` | yes | called by `enroll_ecosystem_market_season` |
| `engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | called by `verify_ecosystem_credits` |
| `engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | called by verify, settle and settlement helpers |
| `engine/ecosystem-markets.ts#ecosystemPermanenceClawback` | yes | called by cancel and pending preview |
| `engine/ecosystem-markets.ts#ecosystemStackingConflict` | yes | called by enrollment guards and verify paths |
| `catalog/ecosystem-markets.ts#ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` | yes | `nutrient_management → ['fertilize']` |
| `tools/registry/advanced-systems.ts` ecosystem tools | yes | `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` |
| `tools/registry/programs.ts` ecosystem tools | yes | `enroll_ecosystem_market_season`, `cancel_ecosystem_enrollment` |
| `verification.ts#evaluatePracticeEvidence` | yes | sole caller `ecosystemFieldPracticeEligible` |
| `operations-log.ts#autoLogEntryForWorkOrder`, `#fileOperationsLog`, `#recordCompletedWorkOrder` | yes | scheduler completion caller |
| `compliance.ts#sweepComplianceFilings`, `financial-lifecycle.ts#advanceFinancialLifecycles` | yes | both Night paths touch ecosystem records |
| `scoring.ts#defaultEcosystemCreditsCents`, `observe-views.ts#ecosystemProgramCatalogue` | yes | NAV and observation |
| `state/invariants-advanced-systems.ts#assertEcosystemRecord` | yes | persisted shape invariant |
| `soil-test.ts#filedSoilTestForYear` | yes | called by `ecosystemSoilTestEvidence` |

## Source-trace checks performed

1. **Exposure/registration** — each of the six tools appears once in
   `TOOL_REGISTRY`; none is a placeholder, none has `agentSafe: false`, an
   `available` predicate or a prerequisite domain; phases are `*` and `M/A/E`.
   `providerVisibleTools`, `exportToolSchemas` and `availableToolsForState`
   publish them.
2. **Schema** — checked the published schema for each tool against the handler
   keys; `enroll_ecosystem_market` receives `cropId` from the shared fallback
   vocabulary; `verify_ecosystem_credits` is a closed schema and cannot carry
   `practiceVerified`; `settle_ecosystem_credits` has no price argument.
3. **Handler → engine** — followed both enrollment handlers, `verify` and
   `settle` into `ecosystem-markets.ts`, the ledger postings, the settlement
   quotes and the clawback posting.
4. **Scheduler/Night** — confirmed the completed work order writes the
   operations-log entry through `recordCompletedWorkOrder`; confirmed both
   `advanceFinancialLifecycles` and `sweepComplianceFilings` process ecosystem
   expiry/settlement.
5. **Observation → scoring → invariants** — checked `get_ecosystem_markets`,
   the sales observation slice, the contract-end alert, the
   `sell_ecosystem_credits` opportunity, `defaultEcosystemCreditsCents` and
   `assertEcosystemRecord`.
6. **Source arithmetic** — 12 credits/acre-year × 900¢ = 10,800¢/acre-year;
   250¢/acre enrollment fee; 3-year gross ≈ 32,400¢/acre. These are catalog
   arithmetic and not an observed economic outcome.

## Critical check — evidence gate contradiction

Reproduced by reading:

- `operations-log.ts#autoLogEntryForWorkOrder` returns
  `{ …, workOrderId: order.id, filedByAgent: false }` for a completed
  `fertilize` order.
- `ecosystem-markets.ts#ecosystemFieldPracticeEligible` builds corroborated
  entries carrying `filedByAgent: entry.filedByAgent` (false).
- `verification.ts#evaluatePracticeEvidence` filters
  `entry.filedByAgent && …`, so those entries are discarded and the outcome is
  `no_filed_practice:nutrient_management`.
- `operations-log.ts#fileOperationsLog` refuses an agent entry for the same
  work order (`ALREADY_FILED`), so the flag cannot be set to true after the
  fact.

This is a source-verified impossibility, not a runtime probe. It is the
blocking finding (EWQ-01).

## Prior caveats re-checked

| Prompt caveat | Status today | Finding |
|---|---|---|
| EW-01 same acre-year can be paid twice through two records | confirmed in current source | EWQ-03 |
| EW-02 in-season tool converts 3-year contract to 1 year | confirmed in current source | EWQ-02 |
| record-status gate | gate itself is sound; expiry not checked before verify | EWQ-15 |
| caller-declared uncertainty | confirmed | EWQ-06 |
| program enumeration | `Observation.ecosystemPrograms` + `get_ecosystem_markets`; no standalone catalogue tool | no finding |
| overlapping records | confirmed | EWQ-03 |
| NAV quirks | confirmed (two low edge cases) | EWQ-12, EWQ-13 |

## What is not verified

- Runtime dispatcher acceptance of any of these tools (no probe).
- Whether the full fixed-seed 365-day run reaches a terminal state (not run).
- Whether the unit tests that encode the pre-remediation log path pass today
  (not run; flagged as EWQ-14).
- Actual cash, NAV or economic outcome of an `eco-water-quality` enrollment.

## Blocker

The single-program loop cannot reach `verified` while EWQ-01 stands. The overall
verdict recorded is **Not functional**.
