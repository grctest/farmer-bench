# Stage 6 — Observation and alerts

**Verdict: Partially functional** — pledged lots their value, receipt status and payoff/release flags are published, but the lender readouts do not disclose the per-lot next enabling tool or the payoff amount, and there is no receipt view before a pledge.

Scenario: seed `warehouse-receipt-audit-1`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days. No runtime probe; all rows `source-verified` unless noted.

## What must be true

`get_lender_status` and `buildObservation` disclose the pledged lot, advance, payoff prerequisite and next enabling tool; a hidden lien is agent friction.

## End-to-end trace

| Trace element | Source reality | Evidence |
|---|---|---|
| Public tools | `get_lender_status` (`finance`, phase `*`, read-only) and the observation embedded in every prompt round; `get_sales_report` / saleable-lot slices include lien badges. | `src/farmbench/tools/registry/finance.ts#get_lender_status`, `src/farmbench/engine/observe.ts#buildObservation` |
| Registration / availability | `get_lender_status` is available in all phases including night/reflection; saleable-lot slices are always built from inventory. | `source-verified` (read-only availability inspection) |
| Handler | `get_lender_status` builds `pledgedCollateral` (value, `lienRelease`, `lienPayoff`, `pledged`), `payoffReadyIds`, `releasedLienIds`, `borrowingBaseCents`. | `finance.ts#get_lender_status` |
| Observation slice | `lenderObservation` returns `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `pledgedLots` (lotId, valueCents, warehouseReceipt, payoffReady, lienReleased), `receiptedGrainCents`, `advanceCents`, `payoffEnablingTool: 'pay_off_lien'`. It returns `undefined` when no pledge/breach/default exists. | `src/farmbench/engine/observe.ts#lenderObservation` |
| Sales slice | `buildSalesObservationSlices` exposes per-lot `pledged`, `payoffReady`, `lienReleased`, `lienTool` (`pay_off_lien` or `release_lien` from state). | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` |
| Engine mutation | Read-only; no state change. | `source-verified` |
| Scheduler / Night | No writer; observation is rebuilt each phase. | `source-verified` |
| Persisted state / invariants | Reads `programsState.applications` and `programsState.funds`; no new state. | `source-verified` |
| Alerts | `SALE_REQUIRES_LIEN_RELEASE` is mapped in `observe-alerts.ts`; the refusal data's state-derived `enablingTool` is the primary hint. No proactive alert warns that a pledged lot is sale-blocked. | `src/farmbench/engine/observe-alerts.ts` |
| Ledger / NAV | None. | `source-verified` |

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `get_lender_status` readable in all phases | Pass | `source-verified` |
| Reachable | Observation contains lender data when pledged | Pass — committed test asserts `buildObservation(state).lender` is `undefined` before pledge and complete after | `tests/collateral-receipt.test.ts` (`committed-artifact`) |
| Effective | Pledged lot and warehouse receipt flag disclosed | Pass (`pledgedLots[].warehouseReceipt`) | `source-verified` |
| Effective | Borrowing-base advance disclosed | Pass (`advanceCents`, `get_lender_status.borrowingBaseCents`) | `source-verified` |
| Effective | Payoff prerequisite and next enabling tool disclosed | **Partial (WR-09)** — `payoffEnablingTool` is global `pay_off_lien`; no per-lot `enablingTool`, no release step, no payoff amount. `get_lender_status` has `payoffReadyIds`/`lienPayoff` but no next-tool field. The sales slice does carry `lienTool` per lot. | `observe.ts#lenderObservation`, `finance.ts#get_lender_status`, `observe-views.ts#buildSalesObservationSlices` |
| Effective | Receipt state visible before any pledge | **Fail (WR-09)** — `lenderObservation` returns `undefined` when `collateralIds.length === 0` unless there is a breach/default, so a receipted but unpledged lot is invisible in the observation. | `observe.ts#lenderObservation` |
| Effective | A hidden lien is not a surprise at sale time | Pass — saleable-lot slices carry `lienTool`, and refusals carry `enablingTool` | `source-verified` |
| Settled | Observation fields survive tick/phase | Pass (derived each build) | `source-verified` |

## Defect (open)

- **WR-09 (Medium):** lender readouts omit per-lot next enabling tool and payoff amount, and the lender observation slice is absent before a pledge.

See [findings-and-fixes.md](findings-and-fixes.md#wr-09).
