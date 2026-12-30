# Stage 2 — Eligibility and advance

**Verdict: Partially functional** — `eligibleCollateralFromState` correctly limits grain eligibility to receipted, unpledged lots and the 60% advance applies once, but eligibility inherits the WR-05 non-grain gap.

Scenario: seed `warehouse-receipt-audit-1`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days. No runtime probe; all rows `source-verified` unless noted.

## What must be true

`eligibleCollateralFromState` must admit only lots with a live receipt, and `collateralAdvanceCents` must expand the borrowing base once by the published advance rate.

## End-to-end trace

| Trace element | Source reality | Evidence |
|---|---|---|
| Public tool / action | Realised through `get_lender_status` (`finance`, phase `*`, read-only) `borrowingBaseCents`; file-based loan limit via `file_lender_package`; draw via `borrow_operating_line`; per-pledge headroom via `pledgedCollateralHeadroomCents`. | `src/farmbench/tools/registry/finance.ts#get_lender_status`, `#borrow_operating_line` |
| Registration / availability | `get_lender_status` and `get_credit_status` are available in all phases on the opening state; `borrow_operating_line` and `file_lender_package` in M/A/E. | `source-verified` (read-only availability inspection) |
| Handler | `get_lender_status` computes `borrowingBaseCents: borrowingBaseFromState(state)`; `file_lender_package` feeds the same base into `operatingLineLimit`. | `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/finance-credit.ts` |
| Engine mutation | `eligibleCollateralFromState(state)` builds `grainWithReceiptsCents` from `state.inventory` filtered by `!pledged.has(lot.id) && hasWarehouseReceipt(applications, lot.id)`, each priced by `collateralOutletLotDecision`. `collateralAdvanceCents` returns `round(eligibleCollateralCents × 0.6)`. | `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `#eligibleCollateralCents`, `#collateralAdvanceCents` |
| Persisted base | The base itself is computed on read; pledged collateral is stored separately in `programsState.funds` under `collateral_value:<id>`. | `source-verified` |
| Scheduler / Night | `interestAccrualNight` recomputes pledged headroom for nightly overdraft draws using `deriveCollateralFunds(next)` and `pledgedCollateralHeadroomCents`; it does not persist rederived values. | `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` |
| Observation / alert | `lenderObservation` publishes `receiptedGrainCents` and `advanceCents: borrowingBaseFromState(state)` only when a pledge/breach/default exists. `get_lender_status` always publishes `borrowingBaseCents`. | `src/farmbench/engine/observe.ts#lenderObservation` |
| Ledger / NAV | No ledger posting. NAV does not add the collateral advance; the same lot remains in the single `inventory` bucket (see stage 7). | `src/farmbench/engine/scoring.ts#collectRawSums` |
| Advance rate | `COLLATERAL_ADVANCE_PCT = 60`; `ADVANCE_RATE_PCT = 0.6`; per-pledge headroom uses the same 60% in `pledgedCollateralHeadroomCents`. | `src/farmbench/engine/credit.ts#COLLATERAL_ADVANCE_PCT`, `#pledgedCollateralHeadroomCents` |
| No double count | Pledged lots are excluded from `grainWithReceiptsCents` and counted only through pledged headroom; `deriveCollateralFunds` skips released ids. | `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `#deriveCollateralFunds` |

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | `get_lender_status` exposes the borrowing base | Pass | `source-verified` |
| Reachable | Receipt → borrowing-base increase is observable | Pass when a real receipted lot exists; the base is also raised by receipted non-grain lots (WR-05) | `source-verified` |
| Executed | Only lots with a live receipt counted | Pass for the receipt predicate; no product check | `src/farmbench/engine/lender.ts#eligibleCollateralFromState` |
| Effective | Advance applies once at 60% | Pass — `collateralAdvanceCents` sums all categories once; pledged lots excluded from the base and added only at draw-time headroom | `source-verified` |
| Effective | Refused/quarantined/contaminated lots do not enter the base | Pass for receipted lots via `collateralOutletLotDecision`; uncontaminated diesel still counts | `src/farmbench/engine/lender.ts#collateralOutletLotDecision` |
| Settled | Base survives next tick / phase | Pass (recomputed from persisted state) | `source-verified` |
| Repeatable | Re-receipt and re-pledge cycle | Re-receipt idempotent; re-pledge gap is WR-08 in stage 3 | `source-verified` |

## Defects (open)

- **WR-05 (High, shared with stage 1):** `grainWithReceiptsCents` accepts any receipted inventory lot, so non-grain book value expands the borrowing base at the 60% advance rate. See [findings-and-fixes.md](findings-and-fixes.md#wr-05).

Note: borrowing-base readouts are not the same as the immediate draw ceiling: `borrow_operating_line` also requires a persisted line limit from `file_lender_package` or pledged headroom. This is a reachability nuance, not a failure of the receipt predicate.
