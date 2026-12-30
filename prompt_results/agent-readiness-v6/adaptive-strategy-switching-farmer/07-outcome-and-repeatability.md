# 07 — Outcome and repeatability

## Evidence header

- Seed `--seed 1` (planned), ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.
- Evidence class: `source-verified` (no runtime probe).

## Scope

Verify plan variance, mixed-domain invariants, cash/NAV and a second pivot or equivalent season
path through day 365. A changed plan record is not proof that the new enterprise ran or that the
year is profitable.

## End-to-end trace

| Concern | Tool / symbol | Path | Persisted state & invariants | Observation / settlement |
|---|---|---|---|---|
| Plan variance after pivot | `get_farm_plan_variance` → `src/farmbench/engine/farm-plan.ts#farmPlanVariance` | compares the filed plan with `buildFinancialReport(state, {fromAbsoluteDay, toAbsoluteDay})` for the plan year, plus `upcomingObligationItems(state, 30)` and `buildBalanceSheetReport(state.ledger)` | `farmPlan.plans` checked by `assertFarmPlanState` | returns revenue/expense/margin variance, upcoming obligations, equity |
| Amendment / re-baseline | `record_farm_plan amend: true` → `recordFarmPlan` | requires an existing plan; appends revision with `supersedes`; `latestFarmPlan` excludes superseded ids and picks the highest revision | `assertFarmPlanState` enforces uniqueness/shape | `get_farm_plan_status` shows the current plan |
| Mixed-domain invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | hub runs on validated ticks (Night close) and on every dispatcher state mutation; delegates to `assertWorkOrders`, `assertCropStands`, livestock/apiary, `assertFarmPlanState`, `assertLandEnterpriseState`, etc. | `schemaVersion === 1`; unique ids; safe ints; domain capability check in `facade.ts#endPhase` | invariant failures become `VALIDATION_ERROR`/`INVARIANT_VIOLATION` rejections or fail-fast `TypeError` on Night close |
| Cash and NAV | `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/state/nav.ts#assessNavAcrossStates` | folds NAV twice (holding vs forced liquidation); opening always holding basis, terminal basis holding only for `completed`; profit = terminal − opening | consumes ledger, livestock, apiary, land, leases, obligations, inventory | mixed-domain NAV is comparable on the same basis; `assessNavAcrossStates` asserts safe integers |
| Terminal settlement | `terminalNavCents`, `bankruptcyReason` | `scoreFarmRun` resolves `bankrupt` before the caller's outcome; terminal basis forced unless completed | persisted score validation reconciles profit | `year-end` might include energy settlement folded into the finance system (`settleEnergyAtYearEndNight`) |
| Repeatability | second pivot / alternate season path | all pivot tools are state-driven and re-callable; `advance_one_day` runs the ordinary phase cascade | state changes persist across phases and years; year-boundary markers use absolute ordinals | no special-case path that would only work on the first pivot |

## Stage assessment

- **Exposed** — pass: plan/NAV/scoring reads and amendment tools are registered.
- **Reachable** — pass: no gate prevents a second pivot; `get_profit_levers` re-evaluates from
  current state each call.
- **Executed** — pass: plan variance and scoring are computed from persisted state.
- **Effective** — pass: `scoreFarmRun` includes livestock/apiary/land/lease components; mixed-domain
  NAV uses the same component rules on both sides.
- **Observable and recoverable** — pass: amendment and variance are visible; invariant failures are
  attributed to a subsystem.
- **Settled and durable** — **partial**: per-pivot settlement is durable for the settled branches;
  the livestock retirement gap (F15-02) can leave stale herd-linked records that survive into
  terminal state.
- **Repeatable and economical** — not verified: no fixed-seed 365-day dispatcher run was executed.
  Source arithmetic cannot establish that a real adaptive pivot season finishes profitable.

## Economic result

Not established. The source proves the mechanics can compose; it does not prove a positive year
after switch costs for a fixed seed. Per the prompt, generic reference profitability is not used
as evidence for this persona.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: mechanics supported in source; economic result unverified
