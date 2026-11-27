# Stage 6: Cash interplay — input-bulk-buyer-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Prepaid inputs, payable-wall visibility, operating-line interest and any actual inventory carrying cost; modeled credit cost distinguished from narrative.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Prepaid posting | `placeInputOrder` debits input/cash once at order time | source-verified |
| In-transit read | `inputOrdersInTransitCents` derives prepaid exposure from scheduled orders | source-verified |
| Payable wall | `upcomingObligationItems` filters by `PAYABLE_SCHEDULED_KINDS` | source-verified |
| Exclusion | `input_delivery` is not in that set, so prepaid bulk buys never appear on the wall | source-verified |
| Interest | `accrueInterest`, `creditDecision` and `creditRatePct` are live for debts/line | source-verified |
| Carrying cost | No per-lot per-day inventory carrying charge exists in finance Night passes | source-verified |
| Terminal basis | `FORCED_LIQUIDATION_HAIRCUTS` discounts stock only at liquidation | source-verified |
| Ledger / NAV | Posting is single-writer and reconciles cash | source-verified |

## Positive path

An agent sees operating-line interest and in-transit totals; credit cost is real for borrowed money.

## Negative / guard path

**IB-05:** prepaid bulk inputs are invisible on the payable wall. **IB-02:** holding a full shed is free until the terminal haircut, so the "carry cost" story is narrative rather than modeled.

## Exact source citations

- src/farmbench/engine/input-market.ts#placeInputOrder#inputOrdersInTransitCents
- src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS#upcomingObligationItems
- src/farmbench/engine/finance.ts#accrueInterest
- src/farmbench/engine/credit.ts#creditDecision#creditRatePct
- src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS

## Evidence labels

**source-verified** for all rows. No **runtime-probed** claim.

## Stage-specific findings

- **IB-02 (High):** no inventory carrying cost.
- **IB-05 (Medium):** prepaid deliveries excluded from payable wall.
