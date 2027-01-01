# Liquidity-manager farmer — agentic readiness audit

Audit of the cash-flow-guardian treasury loop for `prompts/scenario-prompts/34-liquidity-manager-farmer.md`, re-derived from current source on 2026-12-29 and remediated/verified on 2026-12-31.

## Current status (post-remediation, 2026-12-31)

**Verdict: Fully functional at the technical/source level. Persona economics remain unproven by a fixed-seed dispatcher run.**

- **Technical support — fully functional (source-verified + targeted regression tests).**
  All 12 findings (LM-01..LM-12) are implemented and covered by
  `tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts` (17 passing
  tests). The treasury loop is exposed once, phase-open, reachable, executed and
  settled through the ledger/NAV/invariant path. The shared
  `operatingLineDrawCeilingCents` authority now backs `project_cash_flow`,
  `Observation.cashFlow`, `borrow_operating_line` and the Night term-loan
  auto-draw, so the projection, observation and draw gates agree.
- **Economic result — not established.** No fixed-seed 365-day public-dispatcher
  probe for this persona was run. The committed generic baseline is unchanged
  evidence only (not a persona profitability claim).

## Remediation implementation status

| ID | Rank | Status | Summary of fix |
|---|---|---|---|
| LM-01 | Medium | Implemented and verified | `project_cash_flow` uses the shared `operatingLineDrawCeilingCents` headroom and derives `critical` from `projectedBalanceWithCreditCents < 0`; `Observation.cashFlow` uses the same ceiling. |
| LM-02 | Medium | Implemented and verified | `serviceDueTermLoans` already draws within `operatingLineDrawCeilingCents`; regression added. |
| LM-03 | Medium | Implemented and verified | D rating reports `NO_NEW_CREDIT` and refuses approval; regression added. |
| LM-04 | Medium | Implemented and verified | `get_credit_status` now publishes the same `recorded`/`hypothetical` wrapper shape as `get_lender_status`; both descriptions document it. |
| LM-05 | Medium | Implemented and verified | `project_cash_flow` publishes a `coverage` disclaimer naming excluded income sources and the enabling tools. |
| LM-06 | Low | Implemented and verified | Structures lien refusal writes `COVENANT_COLLATERAL_SALE_MARKER`; release clears it. |
| LM-07 | Low | Implemented and verified | Overdraft distress uses the separate `overdraftDays` counter incremented before the gate; regression added. |
| LM-08 | Low | Implemented and verified | `Observation.nav` publishes both `holdingCents` and `forcedCents`; regression added. |
| LM-09 | Low | Implemented and verified | Lender consent is year-stamped (`lender_consent:new_debt:<year>`), so prior-year consent cannot suppress the new year's marker. |
| LM-10 | Low | Implemented and verified | `loan_due:<id>` deadline names `repay_term_loan` instead of the inspection tool. |
| LM-11 | Low | Implemented and verified | `repay_operating_line` description is interest-first and reports `interestPortionCents`/`principalPortionCents`. |
| LM-12 | Low | Implemented and verified | `request_credit` rejects an unresolved `collateralId` with `UNKNOWN_COLLATERAL` before scheduling. |

Regression coverage: `tests/unit/agent-readiness-v6-liquidity-manager-farmer.test.ts`.
See [findings-and-fixes.md](findings-and-fixes.md) for per-finding files/symbols and
[verification.md](verification.md) for exact commands and results.

---

## Pre-remediation snapshot (2026-12-29)

### Verdict

**Partially functional**

- **Technical support** — the treasury tool surface is exposed, phase-open and wired end-to-end in source: all six orientation reads, payables-only projection, operating-line and term borrowing, emergency micro-credit, servicing/refinance, lender package/collateral/lien tools, the Night lending tail and the bankruptcy/dual-basis NAV scoring are present and registered once. Source inspection found **no critical core-loop break**, but found material accuracy/consistency defects in five areas (see below) and no runtime probe was run.
- **Economic result** — **not established by source**. The only related committed artifact is the generic scripted-year baseline (`seed` 1/2/3, `rulesetId` `realism_v1` / baseline `ruleset: standard`, opening scenario `farm-year-1y`, 365-day horizon), which completed all three seeds at `profitable:false`. It does not prove a liquidity persona can stay solvent and profitable, and it is not a fixed-seed dispatcher probe.

## Evidence provenance

- Audit date: 2026-12-29; runtime: **not re-probed** (no fixed-seed dispatcher probe authorised).
- Committed artifact cited: `docs/reference/scripted-year-baseline.json` — seed `1`, `2`, `3`; rulesetId `realism_v1` (artifact field `ruleset: standard`); opening scenario `farm-year-1y`; driver `scripted_farm_year`; horizon 365 days.
- Evidence classes used: `source-verified` (all claims below), `committed-artifact` (baseline only), `historical` (finding continuity only). No `runtime-probed` claim is made.

## Findings summary

| ID | Rank | Summary |
|---|---|---|
| LM-01 | Medium | `project_cash_flow` ignores the persisted lender ceiling and pledged-collateral headroom used by the observation and the borrow handler, so `critical` / `coveredByLineCredit` can disagree with reality |
| LM-02 | Medium | Night `serviceDueTermLoans` auto-draw uses the nominal operating line, bypassing the persisted package ceiling + collateral headroom |
| LM-03 | Medium | `get_credit_status` substitutes `C` for a recorded `D` rating, so its decision can report `approved:true` while `request_credit` refuses `NO_NEW_CREDIT` |
| LM-04 | Medium | `get_lender_status` what-if shape still differs from `get_credit_status` (carried V34-02) |
| LM-05 | Medium | `project_cash_flow` remains payables-only (carried V34-03); disclosed but incomplete for income-scheduled windows |
| LM-06 | Low | `COVENANT_COLLATERAL_SALE_MARKER` has no production writer; `no_collateral_sale_without_consent` can never breach and `lat.md/tool-plumbing.md` claims otherwise |
| LM-07 | Low | Overdraft-distress counter only increments below −200,000¢ while the gate tests `< 0`; small persistent overdrafts never trigger the fee/rating downgrade, and the fee fires one night late |
| LM-08 | Low | Per-round observation exposes only one NAV basis (`finance.navCents`); both bases require `get_nav_breakdown` |
| LM-09 | Low | `lender_consent:new_debt` is cleared at the first Night of the new year, not at the year boundary, leaving a day-1 consent window |
| LM-10 | Low | `loan_due` deadline's `enablingTool` is `get_lender_status` rather than the actionable `repay_term_loan` / `refinance_loan` |
| LM-11 | Low | `repay_operating_line` is described as principal repayment but pays accrued interest first |
| LM-12 | Low | `request_credit` accepts an unresolved `collateralId` and persists a pending pledge for it |

Carried/closed from the prior pass: **V34-01 closed** (caller overrides in `get_credit_status` are now gated behind `whatIf`). **V34-02 open** (LM-04). **V34-03 open** (LM-05).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-orientation.md](01-orientation.md)
- [02-projection.md](02-projection.md)
- [03-borrowing.md](03-borrowing.md)
- [04-servicing.md](04-servicing.md)
- [05-covenants.md](05-covenants.md)
- [06-alerts.md](06-alerts.md)
- [07-solvency.md](07-solvency.md)

## Method

- Re-derived current status source-first from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night scheduler → observation → ledger/NAV → invariants.
- Exported provider schemas were inspected directly from the current registry (`bun -e` import of `exportToolSchemas`); handler-economic claims were derived by reading source, not by running a dispatcher.
- No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified. `prior/` and `probes/` (if present) were not touched.

