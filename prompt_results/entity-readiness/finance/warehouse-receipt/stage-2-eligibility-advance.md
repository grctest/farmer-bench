# Stage 2 - Eligibility and advance

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Eligibility

`eligibleCollateralFromState` (`lender.ts`) filters inventory to lots with
`hasWarehouseReceipt` and sums `collateralOutletLotDecision(lot, state).valueCents`; it adds
livestock with an animal tag, prepaid inputs, insured growing crop and owned-land equity.
`resolveCollateralValueCents` returns null for a lot without a receipt, so an unreceipted
lot can neither be pledged nor counted.

## Advance

`collateralAdvanceCents(collateral) = round(eligibleCollateralCents(collateral) *
ADVANCE_RATE_PCT)`; `borrowingBaseFromState` is the state-derived base used by the lender
readout and draw checks. Each eligible cent enters once: the categories are disjoint and the
value is recomputed from state, not accumulated.

## Storage precondition - WR-05

`recordWarehouseReceipt` verifies only that the lot exists. It neither requires
`lot.storageStructureId` nor checks that the lot is stored grain. A lot freshly harvested
and not yet binned can receive a receipt and become eligible collateral. The tool and docs
say "stored grain lot".

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Only receipted lots are eligible | `lender.ts#eligibleCollateralFromState` | source-verified |
| Advance is one multiplication | `lender.ts#collateralAdvanceCents` | source-verified |
| Receipt does not require storage | `lender.ts#recordWarehouseReceipt` | source-verified |

## Verdict

Partially functional: eligibility and advance are state-derived and single-counted, but the
receipt's own precondition is weaker than advertised (WR-05).
