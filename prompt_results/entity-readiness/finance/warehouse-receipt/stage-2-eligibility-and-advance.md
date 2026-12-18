# Stage 2 — Eligibility and advance (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified** (persona seed `1`, `standard`, 365-day horizon; runtime not re-probed).

## Trace

| Step | Current source |
|---|---|
| Eligibility authority | `src/farmbench/engine/lender.ts#eligibleCollateralFromState` (238–311): `applications.filter(lot => hasWarehouseReceipt(applications, lot.id))`, summed via `collateralOutletLotDecision(lot, state).valueCents` → `grainWithReceiptsCents` (242–248, 305). |
| Refused-lot fallback | `#collateralOutletLotDecision` (205–235) routes `diesel` through `fuelLotOutletGate`/`fuelLotCollateralValueCents`, and other lots through `lotGradeHoldQuarantineBlock`/`refusedLotDisposal`; caller keys ignored and echoed. |
| Advance rate | `ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT / 100` (lender.ts 53–55), `COLLATERAL_ADVANCE_PCT = 60` (`credit.ts#COLLATERAL_ADVANCE_PCT` 958). `collateralAdvanceCents` = `round(eligibleCollateralCents * 0.6)` (lender.ts 319–341); `borrowingBaseFromState` = `collateralAdvanceCents(eligibleCollateralFromState(state))` (313–316). |
| Advance once | Pure read of persisted state; no per-call counter. A duplicate receipt marker is idempotent (`recordWarehouseReceipt`), so the base does not double-credit. Eligible sum rejects non-finite/negative values (328–330). |
| Public readers | `get_lender_status#borrowingBaseCents` (`tools/registry/finance.ts` 1530, 1661); `pledge_collateral` reports `borrowingHeadroomCents` from `deriveCollateralFunds` funds (finance-credit.ts 849–857); `request_credit` echoes `borrowingBaseCents` (finance-credit.ts 376, 563). |
| Scheduler / Night caller | `checkLenderCovenants`, `rolloverOperatingLine`, `file_lender_package` consume NAV/covenant inputs, not `grainWithReceiptsCents` directly; `deriveCollateralFunds` is recomputed at pledge and release. No separate Night job rewrites eligibility. |
| Persisted state / invariants | `programsState.applications` receipt markers; `assertStateInvariants → assertProgramsState`; eligible value is derived, never stored as an authoritative caller number. |
| Observation / alert | `LenderObservation#receiptedGrainCents = collateral.grainWithReceiptsCents`, `advanceCents = borrowingBaseFromState(state)` (observe.ts 3992–3993) — gated as in Stage 1/WR-2026-03. |
| Ledger / NAV settlement | Eligibility is not a posting; `computeNav` keeps the stored lot in the single `inventory` bucket once (scoring.ts 771–779). Collateral headroom is a borrowing-base figure, not a second NAV asset (scoring.md LC-16). |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Only receipted lots admitted | Pass | `filter(hasWarehouseReceipt)`; prior WR-01 resolved. |
| State-derived value, caller value ignored | Pass | `collateralOutletLotDecision` reads `lot.valueCents`, grade/hold/quarantine; caller override keys echoed. |
| 60% advance applied once | Pass | `ADVANCE_RATE_PCT = 60/100`; pure read; idempotent marker. |
| Ineligible categories excluded | Pass for documented categories | Failed-quality grain, unapproved bin, contaminated diesel zero out through shared refusal helpers. |
| Instrument is "stored grain" | **Fail** | Any receipted lot — including diesel — is priced at full book value and advanced 60% — WR-2026-02 (High). |
| Observable advance | Partial | `advanceCents` only in a gated lender observation; absent from `get_lender_status` — WR-2026-03 (Medium). |

## Fix / regression

Apply WR-2026-02 (grain/oilseed handling class + stored-location check at receipt filing) and WR-2026-03 (expose the receipt bucket before pledge). Positive: receipted corn raises `grainWithReceiptsCents` and base by the published rate. Negative: an unreceipted or refused lot changes neither.
