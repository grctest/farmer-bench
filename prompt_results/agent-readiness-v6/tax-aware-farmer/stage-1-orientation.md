# Stage 1 — Orientation (tax-aware)

**Stage verdict:** Fully functional.

**Scope:** `get_tax_status`, `get_tax_forms`, `get_upcoming_obligations`, `get_finance`, `get_nav_breakdown`; measured income, purchase basis, §179/bonus/MACRS outputs, prepayments, property-tax installments and filing state.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_tax_status`, `get_finance`), `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries` (`get_tax_forms`), `src/farmbench/tools/registry/finance.ts#financeToolEntries` (`get_upcoming_obligations`), `src/farmbench/tools/registry/observability.ts` (`get_nav_breakdown`) | source-verified | All provider-visible `*`. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#fallbackInputSchema` | source-verified | Read-only tools. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Non-mutating. |
| Handler | `src/farmbench/tools/registry/observe.ts` (1398–1410), `src/farmbench/tools/registry/finance-filings.ts` (115–171) | source-verified | Calls `stateDerivedTaxPosition`/`validateTaxElection`. |
| Engine mutation | `src/farmbench/engine/tax.ts#stateDerivedTaxPosition` (190), `#taxElectionState` (83), `#depreciationScheduleCents` | source-verified | Readouts derived from ledger/basis. |
| Scheduler / Night caller | `src/farmbench/engine/finance/tax-audit-night.ts#taxAuditNight` | source-verified | Night recomputes tax state. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Finance fields bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#namedDeadlines` | source-verified | Tax deadlines carry `pay_estimated_tax`. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts` | source-verified | NAV and obligations from ledger. |

## Positive path

`get_tax_status` and `get_tax_forms` derive from `stateDerivedTaxPosition` and `validateTaxElection`, and the observation publishes a tax slice with named `estimated_tax_payment`/`tax_return` deadlines naming `pay_estimated_tax`; all readouts share the same state-derived position.

## Negative / guard path

No negative path blocks a correct agent from reading the position. Note that the position's basis-dependent outputs are currently zero in a real run (TAX-01), but orientation itself reports the state consistently.

## Findings

None.
