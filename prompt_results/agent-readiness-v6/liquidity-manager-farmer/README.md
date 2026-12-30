# Liquidity-manager farmer — agentic readiness audit

Audit of the cash-flow-guardian treasury loop for `prompts/scenario-prompts/34-liquidity-manager-farmer.md`, re-derived from current source on 2026-12-29.

## Verdict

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

