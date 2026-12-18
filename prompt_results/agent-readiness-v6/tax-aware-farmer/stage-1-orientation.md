# Stage 1 — Orientation

Persona action: read measured income, purchase basis, §179/bonus/MACRS outputs,
prepayments, property-tax installments and filing state before acting.

Public tools: `get_tax_status` (`*`), `get_tax_forms` (`*`),
`get_upcoming_obligations` (`*`), `get_finance` (`*`), `get_nav_breakdown`
(`*`), plus `get_financial_report` (`*`) and `get_observation` (`*`).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Exactly one registry entry per name; `get_tax_status` at `observe.ts:1768–1786`, `get_finance` at `observe.ts:624–634`, `get_upcoming_obligations` at `finance.ts:1131`, `get_tax_forms` at `finance-filings.ts:79–203`, `get_nav_breakdown` at `observability.ts:1447–1509`. All `phase:'*'`, no `placeholder`/`agentSafe:false`; `providerVisibleTools` admits them (`registry.ts:962–969`), `exportToolSchemas` projects them (`registry.ts:1157–1204`). No duplicate tax read registration exists (grep of `src/farmbench/tools`). **source-verified** |
| Reachable | PASS | No `available`/`prerequisite`/domain gate on any tax read; `availableToolsForState` filters only phase, admission, `available`, `prerequisite`, external-labor and livestock-only names (`registry.ts#availableToolsForState`, 1054–1085). Read-only, no cash/inventory prerequisite. **source-verified** |
| Executed | PASS (static) | Read handlers return `{state, code:'OK', data}` directly. Dispatcher validation/normalization at `invokeToolCore` (`dispatcher.ts:1361–1362`, `normalizeToolArgKeys` `registry-types.ts:354`, `validateToolArgs` `tool-validation.ts:252`). **source-verified**; runtime not re-probed |
| Effective | PASS | `get_tax_status` and `get_tax_forms` both call `stateDerivedTaxPosition(state)` (`observe.ts:1779–1782`; `finance-filings.ts:126`), so the two readouts share one state-derived position. `get_finance` returns `state.finance` (`observe.ts:632`). `get_nav_breakdown` calls `computeDetailedNav`/`reconcileNavBreakdown` (`observability.ts:1472–1490`). **source-verified** |
| Observable & recoverable | PARTIAL | `namedDeadlines` publishes four estimated-tax deadlines (days 90/180/270/360) with enabling tool `pay_estimated_tax` and the day-365 `tax_return` deadline with `file_tax_return` (`observe-alerts.ts#namedDeadlines`, 590 and 966–984), and `noticeEnablingTool` maps tax notice codes (`observe-alerts.ts:4499, 4562–4567`). `upcomingObligationItems` includes property-tax installments (days 31/214) but **not** estimated-tax deadlines (`obligations-night.ts:66–184, 254–283`). The agent is still informed through the deadline wall, so this is not a blocker. **source-verified** |
| Settled & durable | PASS | All reads are pure; no posting. NAV buckets include `prepaid_expenses + prepaid_taxes` as assets and `taxes_payable` inside `outstandingObligationsCents` (`scoring.ts:812–814, 836–837, 1554–1560`). **source-verified** |
| Repeatable & economical | N/A | Read-only; no economy. **source-verified** |

## Complete trace

| Item | Detail | Evidence class |
|---|---|---|
| Public tool / action / schema | `get_tax_status` action `get_tax`, `rateBps` (default 2000); `get_tax_forms` what-if keys `assetClass`/`expensingLimitCents`/`assetCostCents`/`rateBps` (`input-schema-fallbacks.json` tool table, `get_tax_forms`); `get_finance` no args; `get_nav_breakdown` `cursor`/`limit`/`section`; `get_upcoming_obligations` `horizonDays` (default 30) | source-verified |
| Registration / availability | `observeToolEntries`, `financeFilingsToolEntries`, `financeToolEntries`, `observabilityToolEntries`; spread once each into `TOOL_REGISTRY` (`registry.ts` construction); all `phase:'*'` | source-verified |
| Handler | `get_tax_status` → `stateDerivedTaxPosition(state, rateBps)`; `get_tax_forms` → `validateTaxElection` + `stateDerivedTaxPosition` + `depreciationScheduleCents`; `get_upcoming_obligations` → `upcomingObligationItems` | source-verified |
| Engine mutation | None (read-only) | source-verified |
| Scheduler / Night caller | None | source-verified |
| Persisted state & invariants | Reads `programsState.funds` (`tax_basis:*`, `tax_depreciation:*`), `programsState.applications` (`tax_election:*`, `tax_filed:*`, `tax_extension:*`), `finance.taxPrepaidCents`/`taxLastFiled`/`propertyTax*`, ledger postings. `assertStateInvariants` (`state/invariants.ts:127`) guards ledger cash = `finance.cashCents` on every validated tick | source-verified |
| Observation | `buildObservation` (`observe.ts:4013`) projects deadlines/notices; `namedDeadlines` supplies the tax wall | source-verified |
| Ledger / NAV | `get_nav_breakdown` → `computeDetailedNav`/`reconcileNavBreakdown`/`forcedLiquidationBreakdown` (`scoring.ts#computeNav` 1032); prepaid taxes and tax payables included in NAV as above | source-verified |
| Exact symbols | `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (400), `#taxElectionState` (182), `#recordedPurchaseBasisCents` (78), `#taxPrepaidCents` (383); `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (66); `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (590) | source-verified |

## Stage verdict

**Fully functional (source-verified)** for read exposure, shared state-derived
position and deadline disclosure. Runtime success is not claimed. One
non-blocking observation nuance: estimated-tax deadlines appear on the
`Observation.deadlines` wall but not on the `get_upcoming_obligations` payable
wall; both surfaces exist, so no enabling information is lost. See TAX-11 in
`findings-and-fixes.md` for a separate what-if inconsistency inside
`get_tax_forms`.
