# Path: shared safety gate at donation

Scope: whether a held, residue-failed, untraceable or unsound lot is refused by
donation exactly as by a sale. Docs:
`lat.md/compliance-trade.md#Food safety`,
`lat.md/community-welfare.md#Community standing`.

## The gate

`lotConsumptionBlock` (`src/farmbench/engine/food-safety.ts:858`) is the shared
authority. In order it checks:

1. `lotGradeHoldQuarantineBlock` (`:873-874`, defined `:553-588`):
   - positive floor-egg contamination -> `UNSOUND_LOT`,
     `enablingTool: 'dispose_contaminated_eggs'` (`:557-561`),
   - `lotHoldActive(lot, clock.ticks)` -> `RESIDUE_HOLD_ACTIVE`
     (`:562-567`; hold predicate `:473-478`),
   - `quarantined === true` -> `UNSOUND_LOT`, `sample_lot` (`:568-570`),
   - a grade in `UNSOUND_LOT_GRADES` (`:486-495`) -> `UNSOUND_LOT`
     (`:571-577`),
   - a persisted `refusalReason` -> `UNSOUND_LOT` (`:578-586`).
2. Traceability (`traceabilityComplete`) -> `TRACEABILITY_INCOMPLETE`
   (`:875-881`).
3. Residue: a persisted failed outcome, or a seeded `residueTestOutcome` when a
   seed is supplied -> `RESIDUE_HOLD_ACTIVE` (`:882-904`).

`sharedOutletLotBlock` (`:955-977`) wraps it for the seven
`SharedConsumptionOutlet`s (`:917-924`, donation is one) with bushel-only
gating only for insurance/salvage/collateral (`:932-936`).

## Donation wiring

- Lot resolution: `resolveDonationLot`
  (`src/farmbench/engine/community.ts:307-326`) prefers a lot that already
  passes `donationOutletDecision` (`:282-304`, which calls
  `sharedOutletLotBlock(..., 'donation', ...)` at `:294`), and falls back to the
  first product match so an explicit id is still reported verbatim.
- Gift time: the `donate` tool
  (`src/farmbench/tools/registry/community.ts:1380`) re-checks
  `lotConsumptionBlock(lot, state.clock, {seed})` and only then
  `neighbourSaleBlock` (`:1461-1475`). The check runs before any inventory
  mutation (`:1476-1490`).
- A block returns `{ state, code, data: { lotId, productId, enablingTool } }`
  with no state change (`:1465-1475`).

## Assessment

PASS. Donations read the same state-derived hold/residue/traceability/soundness
truth as sales; caller grade or price labels are not consulted. The only
ordering nuance is documented in `findings-and-fixes.md` F2 (the quality-refused
fruit/flower disposal path runs before the safety gate).

Runtime behaviour not re-probed.
