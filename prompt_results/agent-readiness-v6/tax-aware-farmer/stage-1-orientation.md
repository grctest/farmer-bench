# Stage 1 — Orientation

Persona action: read measured income, purchase basis, §179/bonus/MACRS outputs,
prepayments, property-tax installments, and filing state without relying on caller
values. Verify all readouts derive from one state position.

## Evidence matrix

| Gate | Tool / action | Schema (provider, closed) | Availability predicate | Handler | Engine mutation | Night caller | Persisted truth | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_tax_status` (observe / `get_tax`, phase `*`) | **8 keys only**: `cursor,days,from_day,limit,mode,to_day,year_index,zone_id` — `rateBps` omitted | always (`available` undefined, phase `*`) | `observe.ts:1892` reads `rateBps` | none (read) | — | `state.finance`, `ledger`, `programsState` | `{income,deductions,depreciation,expensing,taxableIncome,taxDue,prepaid,balanceDue,refund}` | `taxDue` only; no ledger | `stateDerivedTaxPosition` (`tax.ts:400`) | source-verified |
| Exposed | `get_tax_forms` (finance / `get_tax_forms`, phase `*`) | **8 generic keys only**; omits `assetClass`, `rateBps`, `assetCostCents`, `expensingLimitCents` that the handler reads | always | `finance-filings.ts:82` | none (read); pure `validateTaxElection` what-if | — | `programsState.applications`, `funds` (basis), `finance.taxLastFiled` | form, schedule, election, filing flags, quarterly | none | `stateDerivedTaxPosition`, `depreciationScheduleCents` | source-verified |
| Exposed | `get_upcoming_obligations` (finance / `get_obligations`, phase `*`) | hand schema `horizonDays`/`horizon_days`/`dry_run` | always | `finance.ts:1192` | none (read) | — | obligations + property-tax accumulator | cash payables only; excludes est. tax | none | `upcomingObligationItems` (`observe-views.ts`) | source-verified |
| Exposed | `get_finance` (observe, phase `*`) | closed schema | always | registry | read | — | `state.finance` | cash/debt summary | none | — | source-verified |
| Exposed | `get_nav_breakdown` (observe, phase `*`) | paged `cursor`/`limit`/`section` | always | `observability.ts:1591` | read | — | `computeNav` | named buckets reconcile to NAV | `prepaid_taxes` asset + `taxes_payable` obligation | `computeNav` (`scoring.ts:1141`) | source-verified |
| Reachable | all five | phase allows all day phases | no capacity/cash/cert gating on reads | — | — | — | — | — | — | `availableToolsForState` filter passes (no `available`/`prerequisite`) | source-verified |
| Executed | all five | dispatch validates against broad `validationInputSchema` (permissive every key) | — | — | — | — | — | — | — | `validateToolArgs` (`tool-validation.ts`) | source-verified |
| Effective | readouts share one position | — | — | — | — | — | both `get_tax_status` and `get_tax_forms` call `stateDerivedTaxPosition` | same `income/due/prepaid` | — | `stateDerivedTaxPosition` | source-verified |
| Observable | alerts/deadlines | — | — | — | — | `namedDeadlines` lines 1197-1215 | `stateDerivedTaxPosition` | quarterly `pay_estimated_tax` (90/180/270/360) and annual `file_tax_return` (day 365) | — | `namedDeadlines` (`observe-alerts.ts:780`) | source-verified |
| Settled/durable | reads do not mutate | — | — | — | — | — | survives tick/year (no writes) | — | — | — | source-verified |
| Repeatable | every phase/day | — | — | — | — | — | — | — | — | — | source-verified |

## Trace

1. `TOOL_REGISTRY` has exactly one entry for each of `get_tax_status`,
   `get_tax_forms`, `get_upcoming_obligations`, `get_finance`, `get_nav_breakdown`
   (registry duplicate scan: no duplicate names). None is `placeholder`, all are
   `providerVisible`.
2. `availableToolsForState` filters on phase and optional `available`/`prerequisite`;
   none of the tax reads declare a gate, and `phase: '*'` holds for the three read
   tools. `get_tax_forms` is `phase: '*'` as well.
3. `validateToolArgs` prefers `tool.validationInputSchema` (the broad per-domain
   alias-expanded schema) over `tool.inputSchema` for generated tools. That is why a
   caller *can* pass `rateBps` or `assetClass` to `get_tax_status`/`get_tax_forms` even
   though the provider-visible closed schema does not advertise them: a schema-obedient
   provider cannot send them, so the what-if path is hidden (TAX-AF-02).
4. Both `get_tax_status` and `get_tax_forms` render `stateDerivedTaxPosition(state)`
   (`tax.ts:400`): `incomeCents = measuredTaxIncomeCents`, `deductionsCents =
   election.prepaidInputCapCents`, `depreciationCents = election.depreciationCents`,
   `expensingCents = election.expensingDeductionCents`, `prepaid = min(taxPrepaid,
   income)`, and `taxFormReadout` computes `taxableIncome`/`taxDue`/`balanceDue`/
   `refund`. Both derive from `taxElectionState` -> `recordedPurchaseBasisCents`
   (all `tax_basis:*` funds, deduplicating machine-id / catalog-equipment alias).
5. `get_upcoming_obligations` builds items from `propertyTaxAccrualYearIndex`,
   `propertyTaxAccruedCents` and `propertyTaxInstallmentsPaid` (day 31 and day 214
   installments) — it does not surface quarterly estimated-tax dates; those appear
   only through `namedDeadlines` alerts pointing at `pay_estimated_tax`.
6. `get_nav_breakdown` reconciles to `computeNav`, which counts `prepaid_taxes` as an
   asset and `taxes_payable` in `outstandingObligationsCents` (both source-verified at
   `scoring.ts:913` and `scoring.ts:1677`).
7. Readouts are not gated by cash, so orientation is always possible even in a broke
   state; there is no "next enabling tool" hint in the readout itself, but the
   `tax:estimated:*`/`tax:annual:*` named deadlines carry enabling tools.

## Stage verdict

**Partially functional.** Orientation is available, consistent and state-derived, but
the schema hides the documented what-if inputs (`get_tax_forms`) and the documented
`rateBps` (`get_tax_status`), so a schema-following agent cannot configure the readout
it was told to compare.

## Post-remediation status (2026-12-31)

TAX-AF-02 (provider schema exposes `get_tax_forms` what-if keys, `assetId`/`method`, and
`get_tax_status.rateBps`), TAX-AF-07 (`get_tax_status` description states the day-300
filing window and enabling tools) and TAX-AF-11 (prepaid-input deduction tied to actual
`prepaid_expenses` spend, exposed in `get_tax_forms`) are implemented and verified.
Stage verdict now: **Fully functional (technical)**.
