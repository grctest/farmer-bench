# Stage 1 — Orientation

## Question

Does status expose eligible collateral value, pledged ids, payoff prerequisites
and the release tool **before** the agent borrows or sells?

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1).
- Outcome: **Partially works.**

## What works

- `get_lender_status` (`src/farmbench/tools/registry/finance.ts:1572`) returns
  `borrowingBaseCents` from `borrowingBaseFromState` (`lender.ts:341`),
  `pledgedCollateralIds`, `pledgedCollateral` (value + `lienPayoff` +
  `lienRelease`), `payoffReadyIds`, `releasedLienIds`, `lineLimit` and the
  `nextCovenantCheckDay` / `operatingLineDueDay` clock. The tool advertises
  `contractSummary`, `enablingTool` and `borrowingHeadroomCents`
  (`finance.ts` readout).
- The sales observation slice marks every lot with `pledged`, `payoffReady`,
  `lienReleased` and the next `lienTool` (`pay_off_lien` then `release_lien`)
  via `buildSalesObservationSlices`
  (`src/farmbench/engine/observe-views.ts:1633`), so the badge and the guard
  cannot disagree.
- A `COLLATERAL_PLEDGED` notice is emitted on pledge; `get_lender_status`
  surfaces `pledgedCollateral` entries with `valueCents`, `lienPayoff` and
  `lienRelease` after the pledge.

## What is broken or missing

- **The observation hides lender state until a pledge exists.**
  `lenderObservation` (`src/farmbench/engine/observe.ts:5518`) returns
  `undefined` when `collateralIds.length === 0 && breaches.length === 0 &&
  defaultedLoanId == null`. So an agent sitting on droppable, receipted grain
  sees no `receiptedGrainCents` / `advanceCents` before it pledges; it must
  either call `get_lender_status` or first file a receipt.
- **The reported borrowing base drops to zero after a pledge.** In
  `probe-collateral-loop.seed1.out`, `eligibleCollateralFromState` excluded the
  pledged lot by design (`lender.ts:266`), so `borrowingBaseFromState` fell from
  276,000c to 0c and `get_lender_status` reported `borrowingBaseCents: 0`.
  The real draw ceiling (`borrow_operating_line`) adds
  `pledgedCollateralHeadroomCents(deriveCollateralFunds(state))`
  (`finance.ts:402-434`), which is not reported in the same field. An agent
  reading only `borrowingBaseCents` would conclude its capacity vanished.
- **`lineLimit` also omits pledged headroom.** `get_lender_status` calls
  `operatingLineLimit(effectiveTierCap, effectiveBase, ...)` with
  `effectiveBase = borrowingBaseFromState` (`finance.ts:1616`, `1700`), so the
  published limit is 4,000,000c where the draw allows 4,276,000c. `pledge_collateral`
  does return `borrowingHeadroomCents`, but the status readout does not sum it.
- **Runway projection caps headroom at the nominal line.**
  `observe-views.ts:7928` computes `lineHeadroomCents = min(nominalHeadroom,
  persistedHeadroom)` where `nominalHeadroom` excludes pledged headroom, so a
  pledged-collateral-backed draw cannot cover a payable wall in the runway view.

## Fix

- In `lenderObservation` (`observe.ts:5518`), return the readout whenever
  `eligibleCollateralFromState(state).grainWithReceiptsCents > 0` (not only when
  a pledge exists), or always expose a compact collateral summary.
- In `get_lender_status` (`finance.ts:1616`), add
  `collateralHeadroomCents = pledgedCollateralHeadroomCents(deriveCollateralFunds(state), applications)`
  and expose `effectiveBorrowingBaseCents = borrowingBaseCents + collateralHeadroomCents`
  and add headroom into `operatingLineLimit` before `limitCents`.
- In `observe-views.ts:7928`, include pledged headroom in `nominalHeadroomCents`
  when computing `availableCoverCents`.

