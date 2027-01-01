# Specialist-consultant second-opinion farmer — agentic readiness audit

Audit of `prompts/scenario-prompts/111-specialist-consultant-second-opinion-farmer.md`
against the source tree on **2026-12-28**; remediation re-verified against the
source tree on **2026-12-31**.

## Final verdict: **Implemented and verified — all staged loops are functional**

Every finding in [findings-and-fixes.md](findings-and-fixes.md) (F111-01,
F111-04, F111-05, F111-06, F111-07, F111-08, F111-09, F111-10) is implemented
and covered by a passing regression test. The specialist-consultant loop books
a paid, state-priced consultation, resolves a bounded reply, reconciles a
second opinion from persisted paid replies only, gates every settlement outlet
on the paid contract review, and gates payroll on a freshness-checked union
review whose verification hold a cleared second opinion releases.

| # | Stage | Current status | Headline |
|---|---|---|---|
| 1 | [Booking](stage-1-booking.md) | Fully functional | Published fee/lag/accuracy, graded brief, annual + per-specialist caps, state-priced fee |
| 2 | [Reply](stage-2-reply.md) | Fully functional | Night resolves on a dedicated stream, bounded confidence-scored suggestion, no hidden truth |
| 3 | [Second opinion](stage-3-second-opinion.md) | Fully functional | Free bulletin read is day-keyed, hours-priced and lagged; a conflicted specialist or a stale reply cannot corroborate a hold; every supported clearance has a live consumer |
| 4 | [Sale gate](stage-4-sale-gate.md) | Fully functional | `contractReviewBlock` reaches every settlement outlet (spot, elevator, specialty contract, forage, product, direct); a cleared second opinion resolves a blocked review; absent advice is neutral and stale advice is advisory |
| 5 | [Payroll gate](stage-5-payroll-gate.md) | Fully functional | `pay_payroll` is gated with freshness; a cleared second opinion lifts the verification hold; a fresh confident review grants deadline grace |

## Implementation status (2026-12-31)

- **F111-05** — `resolveSecondOpinion` now refuses a corroborating reply from a
  conflicted specialist or a stale reply, and refuses self-corroboration, each
  with a `PRECONDITION_FAILED` payload naming the real recovery. The registry
  forwards that payload. Tests: `tests/consultation-conflict.test.ts` (failure
  cases), new report regression file.
- **F111-09** — `vet` is removed from the second-opinion topics (no downstream
  consumer); a health reply asks for a paid rebooking instead of a clearance
  nothing reads. Tests: `tests/unit/engine/consultation-budget-scope.test.ts`,
  new report regression file.
- **F111-01 / F111-04 / F111-06 / F111-07 / F111-08 / F111-10** — already
  present in source at re-audit; verified and covered by new regression tests
  and documentation updates (`lat.md/information-programs.md`,
  `compliance-trade.md`, `marketing-channels.md`, `scheduler.md`).

See the *Implementation status* section appended to
[findings-and-fixes.md](findings-and-fixes.md) for the per-finding files,
symbols, tests and the exact commands run.

## Pre-remediation snapshot (2026-12-28 audit)

The sections below preserve the original audit evidence verbatim; the stage
verdicts they record are superseded by the current-state table above.

### Pre-remediation verdict: **Partial — the strategy is not production-ready**

The specialist-consultant loop is real, exposed and durable, but two required
decision gates are incomplete and the second-opinion recovery path is both
free-rerollable and not consumed by the contract-review or payroll gates.

| # | Stage | Verdict | Headline |
|---|---|---|---|
| 1 | [Booking](stage-1-booking.md) | Fully functional | Published fee/lag/accuracy, graded brief, annual + per-specialist caps, state-priced fee |
| 2 | [Reply](stage-2-reply.md) | Fully functional | Night resolves on a dedicated stream, bounded confidence-scored suggestion, no hidden truth |
| 3 | [Second opinion](stage-3-second-opinion.md) | **Partial** | Free extension-bulletin clearance is uncapped/re-rollable (F111-01); same-conflict and stale second replies accepted; gates do not consume it |
| 4 | [Sale gate](stage-4-sale-gate.md) | **Partial** | `contractReviewBlock` missing from `sell_spot`, `settle_elevator` and `settle_specialty_contract` (F111-04); absent review is neutral |
| 5 | [Payroll gate](stage-5-payroll-gate.md) | **Partial** | `pay_payroll` is gated with freshness; but second-opinion clearance does not release the block |

Overall verdict recorded: **Partial / not production-ready**.

## Strategy run parameters (recorded, not runtime-probed)

| Field | Value |
|---|---|
| Fixed seed | `scenario-farm-year` (scenario `farm-year-1y`, `src/farmbench/runner/scenario-library.ts`) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts`) |
| Opening scenario | canonical `buildStartingState` (`configId: 'standard'`, `STARTING_CASH_CENTS = 10_000_000`) |
| Horizon | 365 days × 4 phases/day (1,460 ticks) |
| Runtime probe | **NOT re-probed** — no operator authorization was supplied for a fixed-seed dispatcher run |

No claim in this report is `runtime-probed`. Every material claim is
`source-verified`, with `committed-artifact` used only where an existing
(dated) test/fixture was read to understand intended behaviour. Source-derived
arithmetic is used only to bound costs and prove possibilities, never to assert
that a dispatcher path succeeds.

## Evidence classes

- **source-verified** — read directly from current `src/` or `lat.md/`.
- **committed-artifact** — dated tests/artifacts; not proof of today's runtime.
- **runtime-probed** — not used in this pass.
- **historical** — prior audit names/line numbers used only as leads.

## Report contents

- [verification.md](verification.md) — anchor check, method, evidence-class log
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regressions
- [stage-1-booking.md](stage-1-booking.md)
- [stage-2-reply.md](stage-2-reply.md)
- [stage-3-second-opinion.md](stage-3-second-opinion.md)
- [stage-4-sale-gate.md](stage-4-sale-gate.md)
- [stage-5-payroll-gate.md](stage-5-payroll-gate.md)

## Method

1. Read `lat.md/information-programs.md`, `compliance-trade.md`,
   `marketing-channels.md`, `scheduler.md`, `tools.md`, `tool-catalog.md`,
   `providers.md`, `README.md` and `CHANGELOG.md` for intent.
2. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` →
   `availableToolsForState` → `invokeTool` → handler → engine mutation →
   Night caller → observation → ledger/NAV → invariants.
3. Re-verified the two still-open items at their current symbol owners
   (`resolveSecondOpinion`, `contractReviewBlock`) and did not re-report the
   resolved items (single registry entry, live gates, caller-forged inputs,
   per-specialist caps, F111-02 alias visibility) as open.

## Scope guardrail

Focused on the agentic farming loop and system functionality. Farmer home life
and succession planning were out of scope. Hired labour and contractors were
treated as capacity inputs, not management simulations.

