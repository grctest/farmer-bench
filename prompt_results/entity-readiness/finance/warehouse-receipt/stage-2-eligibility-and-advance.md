# Stage 2 — Eligibility and advance

**Stage verdict: fully functional.**

`eligibleCollateralFromState` admits only lots carrying a live receipt marker, and `collateralAdvanceCents` applies the published advance rate once. The value is state-derived through the shared collateral-outlet decision.

## Evidence matrix

| Gate | Evidence |
|---|---|
| Exposed | Read paths exported in `public/engine.ts:373` and `public/engine-finance.ts:148` (`collateralAdvanceCents`). |
| Reachable | Called by `borrowingBaseFromState` (`lender.ts:308-310`), `get_lender_status` (`finance.ts:1285`) and `pledge_collateral` headroom (`finance-credit.ts:819-822`). |
| Executed | `eligibleCollateralFromState` `lender.ts:233-305`; `collateralAdvanceCents` `lender.ts:333-335`. |
| Effective | Receipted grain value = sum of `collateralOutletLotDecision(lot, state).valueCents` over lots passing `hasWarehouseReceipt` (`lender.ts:237-242`). Advance = `round(eligible * ADVANCE_RATE_PCT)` where `ADVANCE_RATE_PCT = COLLATERAL_ADVANCE_PCT/100 = 0.60` (`lender.ts:48`, `credit.ts:832`). |
| Observable | `EligibleCollateral.grainWithReceiptsCents` returned at `lender.ts:299`; published in observation at `observe.ts:2904`. |
| Settled | Pure read; no mutation. |
| Repeatable | Deterministic pure function. |

## Trace

- Public surface: `get_lender_status` reports `borrowingBaseCents` (`finance.ts:1386`); observation reports `receiptedGrainCents` and `advanceCents` (`observe.ts:2904-2905`).
- Handler/engine: `eligibleCollateralFromState` filters on `hasWarehouseReceipt` and prices each lot with `collateralOutletLotDecision` (`lender.ts:199-229`, `237-242`); `collateralAdvanceCents` multiplies the eligible total by 0.60 (`lender.ts:333-335`).
- Persisted state: none; derived from inventory + applications.
- Ledger/NAV: no direct posting; feeds borrowing headroom.
- Source symbols: `lender.ts#eligibleCollateralFromState`, `lender.ts#collateralAdvanceCents`, `lender.ts#ADVANCE_RATE_PCT`.

## Assessment

WR-01 from the prompt brief is resolved in current source: receipted grain is derived from live receipts, not total inventory (`lender.ts:237-242`). The advance rate is single-sourced (`credit.ts:832` → `lender.ts:48`). No defect found at this stage.
