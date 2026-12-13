# Stage 9 - Profit, invariants and repeatability

A fixed-seed year must reconcile facility cost, hauling, fees and fines against nutrients returned, and a second season must prove mass balance and due dates persist.

**Verdict: Partial (source-level); economics not verifiable.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Mass balance is persisted | Pass | source-verified | `withMassDelta` filled/clamp loss (`src/farmbench/engine/manure-storage.ts:677-690`); reconciliation baseline (`:696`, `1214`) |
| Cash and fines post once | Pass | source-verified | Overflow marks (`:589-616`); penalty markers (`src/farmbench/engine/compliance.ts:645-706`) |
| Invariants validate the seams | Pass | source-verified | `src/farmbench/engine/state/manure-invariants.ts` (`:144-163` plan shape, `:344` facility cap); `#assertStateInvariants` in `src/farmbench/engine/state/invariants.ts` |
| Year-boundary durability | Pass (structural) | source-verified | Plan, filings, facility levels and windrows are persisted state read by year-indexed helpers (`mmpCadenceWindow`, compost age ordinals) |
| NAV includes the relevant liability correctly | **No** | source-verified | `src/farmbench/engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents:81-90` subtracts every filed fee for `recordsRetainedThroughYearIndex >= clock.yearIndex`, although the fee was already paid in cash - a five-year NAV understatement |
| Second-season repeatability | Not evidenced | needs-runtime | No multi-season artifact |
| Profitability | Not evidenced | needs-runtime | Provisional manure and fee values; no fixed-seed run |

## Full trace

- **Public tool/action:** the full loop `manage_manure` -> `apply_manure` -> `file_report`.
- **Handler:** storage, application and compliance handlers.
- **Mutation:** facility mass, plan filings, ledger.
- **Night caller:** `finance-system.ts:198`; `lending-night.ts:129`, `171`.
- **Observation:** NAV breakdown (`get_nav_breakdown`) and the manure alerts.
- **Ledger effect:** build cost, labour, filing fee, fines.
- **Source symbols:** `complianceLiabilityNavValueCents`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`.
- **Evidence class:** source-verified for the structure; needs-runtime for profit.

## Analysis

The state is durable and the mass balance is explicit, so a second season would not corrupt identity. What cannot be claimed from source is profitability. One NAV defect is source-visible: paid filing fees are re-subtracted as a liability while their cash is gone, so the entity's cost is double counted in NAV for five years.

## Stage findings

- **MMP-04 (Low):** NAV double counts paid MMP filing fees as a liability.
- **MMP-05 (Low):** profitability and repeatability are not evidenced.
