# Findings and fixes — liquidity-manager farmer (v4)

Re-derived against current source. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed)**. Status: `FIXED` = v3 finding closed by an applied post-v3 fix; `still-open` = confirmed present now. LM-1/2/3/4/6/7 were closed by the post-v3 "state-derived lender reads" pass (`lat.md/agent-readiness.md#V3 findings remediation`); LM-5 remains still-open (partial: seed 1 unprofitable, no treasury band).

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| LM-1 | Critical | FIXED | Package doc vocabulary matches engine. |
| LM-2 | High | FIXED | Lender status state-derived; `whatIf` overrides. |
| LM-3 | High | FIXED | Credit rating/prime state-derived; `ignoredArgs`. |
| LM-4 | High | FIXED | Pledged collateral raises draw cap. |
| LM-5 | High (design) | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no treasury band. |
| LM-6 | Medium | FIXED | Real commercial-denial screen. |
| LM-7 | Medium | FIXED | Covenant step-up feeds Night interest. |
| LM-8 | Medium | still-open | Projection payables-only. |
| LM-9 | Medium | still-open | No report selector. |
| LM-10/11/12 | Low | still-open | Alert action, treasury levers, credit status. |

---

## LM-1 (Critical) — FIXED: lender package vocabulary

**Current evidence:** `src/farmbench/tools/registry/finance-credit.ts:353` builds `known = new Set<string>(LENDER_PACKAGE_DOCUMENTS)` (imported at `:39`), where the engine constant (`src/farmbench/engine/lender.ts:42-49`) lists the six required docs. The v3 "only one name overlaps / package never complete" defect is closed.

## LM-2 (High) — FIXED: lender status reads state

**Current evidence:** `src/farmbench/tools/registry/finance.ts:983-1104` derives `navCents` via `computeNav(state)`, `covenantInputs` via `covenantInputsFromState`, `filed` via `lenderFiledDocuments`, `base` via `borrowingBaseFromState`, and `day` via `state.clock.day`; caller overrides are gated behind `whatIf === true` (`:1014-1047`) and reported in the response (`:1092`). The v3 "zeros after filing" defect is closed.

## LM-3 (High) — FIXED: credit uses state rating/prime

**Current evidence:** `src/farmbench/tools/registry/finance-credit.ts:134-145` obtains `ratingRaw = creditRatingFromApplications(applications)` and `primePct = DEFAULT_PRIME_PCT`, and pushes caller `rating`/`primePct` into `ignoredArgs`; the decision/rate use the state values (`:192-259`). The v3 self-certified A / prime-0 mint is closed.

## LM-4 (High) — FIXED: collateral unlocks credit

**Current evidence:** `src/farmbench/engine/finance.ts:237-245` `borrowOperatingLine` adds `pledgedCollateralHeadroomCents(state.programsState.funds)` to `operatingLineCents` in its cap check; `finance-credit.ts:528` reports the same headroom. The v3 "headroom reported but never consumed" defect is closed.

## LM-5 (High design) — still-open (partial): published flags verified, seed 1 unprofitable

`docs/reference/scripted-year-baseline.json:18-43` seed 1 −478,835c with `profitable: false`, seeds 2/3 +945,707c/+1,469,650c with `profitable: true`; `scripts/check-reference-year.ts:40-55` fails closed when a published flag disagrees with recomputed profit. Residual: seed 1 is unprofitable, cash earns nothing and no treasury band exists.

## LM-6 (Medium) — FIXED: real denial screen

**Current evidence:** `finance-credit.ts:175-186` computes `navCents = Math.max(0, computeNav(state).total)`, `debtToAsset`, `workingCapitalRatio = cash/debt`, `dscr = cash/nav`, and calls `commercialDenialReason` with these real inputs; a denial records a `commercial_denial:` marker (`:223-227`). The v3 cash/cash + hardcoded-1.2 screen is closed.

## LM-7 (Medium) — FIXED: step-up is live

**Current evidence:** `src/farmbench/engine/finance/lending-night.ts:58-69` computes `lineRateBps` from `DEFAULT_PRIME_PCT + creditRateSpreadPct(rating) + stepUpPts`, where `stepUpPts = state.programsState.funds['lender_spread_step_up_pts']` (`:61-62`); the waiver writes that marker (`src/farmbench/engine/lender.ts:676-677`). The v3 "dead seam / hardcoded 800 bps" is closed.

## LM-8/9/10/11/12 — still-open

- **LM-8:** `src/farmbench/tools/registry/finance.ts:928-941` still `projectedBalanceCents = cash - obligations.totalCents` with `ledgerCashFlow: buildCashFlowReport` (historical).
- **LM-9:** `financialReportTool` (`src/farmbench/tools/registry/observe.ts:138-...`) still accepts only `days`/`from_day`/`to_day`/`category`/`monthly`; no `report` selector (source-verified).
- **LM-10:** `cashFlowAlerts` (`src/farmbench/engine/observe-views.ts:1939-1949`) now has an `enablingTool: 'project_cash_flow'` hint but still names a read tool and no structured `requires` action (source-verified).
- **LM-11:** `src/farmbench/engine/profit-opportunities.ts` has no treasury/cash-flow lever (grep-verified).
- **LM-12:** `src/farmbench/tools/registry/finance.ts:954-971` `get_credit_status` still defaults `rating:'B'`/`product:'government_direct'`/`amount 0` without reading state.

Fixes: as per v3 — honest `basis` discriminator + receivables/income projection (LM-8); `report` selector wired to both builders (LM-9); structured `requires: 'borrow_operating_line'` (LM-10); low-relevance cash levers (LM-11); state-seeded credit status with `whatIf` overrides (LM-12).

## v3 findings closed by applied fixes

LM-1, LM-2, LM-3, LM-4, LM-6, LM-7. LM-5 remains still-open (partial: seed 1 unprofitable, no treasury band). Retained as still-open: LM-8, LM-9, LM-10, LM-11, LM-12.
