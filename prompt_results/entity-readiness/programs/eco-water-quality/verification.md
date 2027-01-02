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

---

# Implementation verification (2026-01-01)

> The audit section above records the 2026-12-29 source-only snapshot and is
> kept as history. Everything below is the post-implementation state: the
> findings above were fixed in `src/` and verified with targeted tests.

## Scope and guards

- No full fixed-seed 365-day dispatcher run and no live model provider.
- No golden/reference artifact regeneration (`golden:update`,
  `reference:year`, `api:manifest` were not run).
- Source, tests and `lat.md` were updated only for the EWQ findings
  (`lat.md` needed no change: every ecosystem claim it makes stayed true).

## Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/programs-eco-water-quality.test.ts` | 26 pass, 0 fail (`EWQ-01`..`EWQ-15`) |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts tests/ecosystem-evidence.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/ecosystem-settlement-once.test.ts tests/ecosystem-evidence.test.ts tests/unit/entity-readiness/programs-eco-carbon-cover.test.ts tests/unit/entity-readiness/programs-eco-biodiversity.test.ts` | 52 pass, 0 fail |
| `bun test tests/unit/engine/enh-eco-clawback.test.ts tests/unit/engine/p0-energy-ecosystem-integrity.test.ts tests/unit/agent-readiness-v6-ecosystem-credit-stacking-farmer.test.ts tests/unit/engine/ecosystem-sales-readiness.test.ts` | 35 pass, 2 fail — **unrelated**: `p0-energy-ecosystem-integrity` power-export phase gate (`PHASE_NOT_ALLOWED` vs `OK`/`NOTHING_TO_SETTLE`); the ecosystem tests in that file pass (season expiry/auto-settle, season tool reachability, permanence standing) |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts tests/unit/engine/crp-carbon-double-dip.test.ts tests/unit/fail-closed-evidence.test.ts` | 21 pass, 2 fail — **unrelated**: A10 `appeal_contract_default` / `quote_elevator_inspection` return `INVARIANT_VIOLATION` from a concurrent invariant edit; all ecosystem tests in those files pass |
| `bunx biome check src/farmbench/engine/ecosystem-markets.ts src/farmbench/tools/registry/advanced-systems.ts tests/unit/entity-readiness/programs-eco-water-quality.test.ts` | 0 errors, 4 warnings (3 pre-existing `noShadow` in `advanced-systems.ts`, 0 in the new test) |
| scoped `tsc --noEmit` over the three touched files | no diagnostics emitted within the 240 s cap (environment-limited; the repo type check runs multi-minute) |

## New regression coverage

`tests/unit/entity-readiness/programs-eco-water-quality.test.ts` (26 tests):

- **EWQ-01** — completed `fertilize` work order (machine-filed entry,
  `filedByAgent: false`) + current-year soil test → enroll `OK`, verify `OK`,
  record `verified`, 456 credits, quote 410,400¢. No order → practice gate
  `no_filed_practice:nutrient_management` / `missing_practice_action:fertilize`
  and verify `invalid_evidence`.
- **EWQ-02** — annual record: `contractYears` 3, `termYears` 3,
  `permanenceYears` 3; season record: term 1 ending day 365, `permanenceYears`
  3; catalog view publishes `contractYears` 3, `seasonContractYears` 1,
  `permanenceYears` 3.
- **EWQ-03** — shared `ecosystem:F-001:0` once key; an active 3-year record
  blocks a different program on the same field in year 1 (`PROGRAM_CONFLICT`)
  while another field succeeds; the live annual tool refuses a year-1 overlap.
- **EWQ-04** — year 0 settle → year 1 re-verify (marker cleared) → settle OK
  with a second field-year once key; same-year double settle → `ALREADY_SETTLED`.
- **EWQ-05** — alfalfa stand + caller `cropId: 'corn'` →
  `FIELD_PRACTICE_INELIGIBLE` (`crop_stand_mismatch`), no fee posted; corn
  stand → OK, 10,000¢ (250¢ × 40 ac) fee.
- **EWQ-06** — caller `measurementUncertaintyPct: 0` echoed as ignored; credits
  still use the derived 5% soil-test uncertainty; a heavy-rain soil test that
  invalidated nitrate → `missing_soil_test`, retryable, 0 credits.
- **EWQ-07** — completed work order gives `evidenceLogged >= 1` with no agent
  filing; an operator-filed entry counts once.
- **EWQ-08** — `reversal_pct: 50` applies a 50% clawback past permanence;
  `reversal_pct: 0` applies none.
- **EWQ-09** — post-permanence cancel returns `cancelled: true` with status
  `cancelled` and 0 clawback; an early exit inside permanence claws back 2×.
- **EWQ-10** — `advanceFinancialLifecycles` settles from `settlementQuoteCents`
  without `ecosystemPrograms`, one once-key posting, record `expired` + marker.
- **EWQ-11** — observation `enablingTool` is `verify_ecosystem_credits` while
  enrolled and `settle_ecosystem_credits` once verified.
- **EWQ-12** — a ledger once key without the record marker zeroes the read
  tool's `navCents` and `totalNavCents`.
- **EWQ-13** — a typed-only settlement marker is not double-counted in scoring
  NAV.
- **EWQ-15** — a record past `endsYearIndex`/`endsDay` returns `contract_expired`.

## Remaining unverified

- A full fixed-seed 365-day dispatcher run (the seed
  `fixed-eco-water-quality-audit` remains recorded for any future probe).
- The two unrelated failures listed above belong to other entities' in-flight
  work, not to `eco-water-quality`.
