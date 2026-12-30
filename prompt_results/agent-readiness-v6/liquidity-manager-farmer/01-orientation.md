# 01 — Orientation

## Scope

`get_upcoming_obligations` (`*`), `get_nav_breakdown` (`*`), `get_financial_report` (`*`), `get_credit_status` (`*`), `get_lender_status` (`*`), and `get_profit_levers` (`*`) — payable wall, dual-basis NAV, debt, cash, rating, borrowing base, covenants, enabling tools, and whether both NAV bases are reachable every round.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: seed `1`/`2`/`3`, rulesetId `realism_v1` (artifact `ruleset: standard`), opening scenario `farm-year-1y`, horizon 365 days. All claims below are `source-verified` unless marked `committed-artifact`.

## Stage verdict

**Fully functional (source-verified).** All six orientation tools are registered exactly once, phase `*`, and read-only (`get_*` ⇒ `isReadOnlyTool`). Every one is admitted by `providerVisibleTools()` and `availableToolsForState()` (no `available`/`prerequisite` predicate on any of them). Both NAV bases are exposed via `get_nav_breakdown`; the per-round `Observation` carries only one mark (LM-08).

## Evidence matrix

| Gate | Tool / symbol | Registration + availability | Handler | Engine read | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `get_upcoming_obligations` | `finance.ts` order 26.5, phase `*`, `readOnly:true`; one entry | `invoke` in same entry | `upcomingObligationItems` (`obligations-night.ts`), `upcomingNamedDeadlines`, `deadlineObservation`, `coopDefaultExposure` | `Observation.cashFlow` reuses the same `upcomingObligationItems(state, 14)` | source-verified |
| Exposed | `get_nav_breakdown` | `observability.ts` order 6.6, domain `observe`, phase `*` | `getNavBreakdown.invoke` | `computeDetailedNav`, `forcedLiquidationBreakdown`, `reconcileNavBreakdown`, `withNpcCapacityAdjustmentForState` | Both `holding` and `forced` sections returned each call | source-verified |
| Exposed | `get_financial_report` | `observe.ts` order 6.5, phase `*`, `financialReportTool` | `financialReportTool` | `buildFinancialReport` (`financial-report.ts`) over `state.ledger` | n/a (explicit read) | source-verified |
| Exposed | `get_credit_status` | `finance.ts` order 27, phase `*`, `schemaWithExtraArgs` | `invoke` | `creditDecision`, `creditProductAvailable`, `creditRateBps`, `borrowingBaseFromState`, `lenderLineLimitCents`, `operatingLineRateBps`, `lenderStandingTermFactor` | `Observation.finance` / `emergencyLoan` | source-verified |
| Exposed | `get_lender_status` | `finance.ts` order 31, phase `*`, `schemaWithExtraArgs` (`whatIf`, `filedDocuments`) | `invoke` | `covenantInputsFromState`, `covenantResults`, `lenderPackageStatus`, `borrowingBaseFromState`, `operatingLineLimit`, `operatingLineRollover`, `lenderReadoutExtras`, `resolveCollateralValueCents` | `Observation.alerts` (covenant/line notices) | source-verified |
| Exposed | `get_profit_levers` | `profit-levers.ts` order 151.5, domain `finance`, phase `*`, `readOnly:true` | `profitLeversToolEntries[].tool.invoke` | `visibleValidatedProfitOpportunities`, `fullOpportunityReport`, `specialtyCropEconomicsBand` | `Observation.opportunities` (bounded slice of same catalog) | source-verified |
| Reachable | All six | `availableToolsForState` → `toolsForPhase` (`*` matches every phase) → admission; no `available()` gate; read-only so callable even in non-interactive night (`isReadOnlyTool`) | — | — | — | source-verified |
| Executed | All six | Boundary: `invokeToolCore` → `normalizeToolArgKeys` → `validateToolArgs` (Ajv over `validationInputSchema`); `unsupportedToolArgs` policy | real handlers (no placeholder flag); handler-result codes are registered | — | — | source-verified |
| Observable | `Observation.cashFlow` | `buildObservation` projects `upcomingObligationItems(_,14)` into `{payableCents, overdueCents, lineHeadroomCents, runwayDays, critical}` | — | `lenderLineLimitCents` + `pledgedCollateralHeadroomCents` | `Observation.finance.navCents` single basis (LM-08) | source-verified |

## Complete trace

1. **Registry exposure.** `financeToolEntries` (finance.ts) contains `get_upcoming_obligations` (26.5), `get_credit_status` (27), `get_lender_status` (31). `observeToolEntries` (observe.ts) contains `get_financial_report` (6.5). `observabilityToolEntries` (observability.ts) contains `get_nav_breakdown` (6.6). `profitLeversToolEntries` (profit-levers.ts) contains `get_profit_levers` (151.5). `TOOL_REGISTRY` asserts name uniqueness at construction; `providerVisibleTools` applies `isAgentAdmitted` (no placeholders here).
2. **Provider schema.** `exportToolSchemas` emits each tool with a closed schema. `get_upcoming_obligations` has a hand-written closed schema (`horizonDays`/`horizon_days`/`dry_run`); `canonicalizeProviderSchema` keeps the snake_case alias while `normalizeToolArgKeys` maps `horizon_days`→`horizonDays` before dispatch. `get_credit_status` and `get_lender_status` use `schemaWithExtraArgs('…','finance',…)`; `whatIf` comes in through `COMMON_TOOL_ARG_KEYS`. `get_nav_breakdown`, `get_financial_report` and `get_profit_levers` are hand/generated reads with the published paging/filter keys (`cursor`,`limit`,`offset`,`section`; `days`,`from_day`,`to_day`,`category`,`monthly`; `focus`).
3. **Availability.** `availableToolsForState` returns every `*` tool for the phase; `isToolAvailableInPhase` normalises `M/A/E/N/R` codes. None of the six carries an `available(state)` predicate or `prerequisite`, so orientation is never hidden by farm state.
4. **Execution + state.** All six are reads: handlers return `{state, code:'OK', data}` with the original `state`; `invokeToolCore` skips `assertStateInvariants` only when the state is reference-identical. Rejection paths are validation errors with `ignoredArgs`/`unsupportedArgs`, never state-mutating.
5. **Observed truth.** `get_upcoming_obligations` merges `upcomingObligationItems(state, horizon)` (wages, scheduled payables of kinds `contractor_booking|lease_payment|coop_capital_call|crop_share`, recorded obligations, all term loan balances, crop premiums, non-crop renewal premiums, fixed-lease installments, property-tax installments, `mandatoryPaymentFailure`, unpaid co-op call receivables) with `upcomingNamedDeadlines` (fsa, line_due/covenant_check, term loan due, option/futures expiry, contract delivery, contract appeal, certification expiry), plus `planningDeadlines` and `coopDefaultExposure`. Receivables are excluded by construction.
6. **NAV exposure.** `get_nav_breakdown` always returns `holding` and `forced` `navBasisSection`s, each with `totalCents`, `components`, `memoOnly`, `reconciliation`; plus `basisLabels` via `reconcileNavBreakdown`. `scoreFarmRun` always returns `openingBases` and `terminalBases` with both `holding` and `forced`. The per-round `Observation.finance.navCents` is a single terminal-basis mark (`terminalNavCents(state, isBankrupt(state)?'bankrupt':'completed')`) — see LM-08.
7. **Covenants/borrowing base.** `get_lender_status` reports `covenantInputs` (state-derived: current assets/liabilities from ledger accounts, total debt = `debtCents` + term loans + `accrued_interest`, `capexCents` = max(funds marker, ledger debits to equipment/structures/land this crop year), `insuranceMaintained` via `cropPolicyActiveFor` with no cropId, `no_new_debt`/`no_collateral_sale_without_consent` via covenant markers), the seven `covenantResults`, `package`/`filedDocuments`, `lineLimit`, `rollover`, `standingBand`, `pledgedCollateral`, `enforcementActive`, `nextCovenantCheckDay` = 306, `nextDue` from `upcomingObligationItems(state,30)`.

## Findings surfaced

- **LM-08** — observation exposes only one NAV basis per round (both require `get_nav_breakdown`; tool is `*` so still reachable).
- **LM-04 (V34-02)** — `get_lender_status` what-if readout is nested (`recorded`/`hypothetical`) while `get_credit_status` is flat + `hypothetical`; see `findings-and-fixes.md`.
- **V34-01 closed (re-verified)** — `get_credit_status` only applies caller `rating`/`product`/`amountCents`/document flags when `whatIf === true`; otherwise it echoes them in `ignoredArgs` and reports the state-derived values (finance.ts `get_credit_status` `invoke`).

