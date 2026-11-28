# Stage 6: Cash interplay — input bulk-buyer farmer

## Stage verdict

Partially functional (source-verified), with High IB-02 and Medium IB-05.

## Scope

Prepaid inputs, payable-wall visibility, operating-line interest and any actual inventory carrying cost; distinguish modeled credit cost from narrative.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Payable-wall and finance reads published | source-verified |
| Reachable | Finance/credit seams live | source-verified |
| Executed | `accrueInterest`/`creditDecision` run | source-verified |
| Effective | No per-lot carry charge; `input_delivery` not in payable kinds | source-verified |
| Observable | `get_upcoming_obligations` omits prepaid deliveries | source-verified |
| Settled | Prepaid cash posts once | source-verified |
| Repeatable | No carry cycle | source-verified |

## Positive path

An operating line accrues interest; contractor/lease payables appear with due days.

## Negative / guard path

**IB-02:** holding stock incurs no carrying cost. **IB-05:** prepaid input deliveries never appear on the payable wall.

## Exact source citations

- src/farmbench/engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS#upcomingObligationItems
- src/farmbench/engine/finance-system.ts#createFinanceSystem; src/farmbench/engine/finance.ts#accrueInterest; src/farmbench/engine/credit.ts#creditDecision#creditRatePct
- src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific findings

- **IB-02 (High):** no inventory carrying cost.
- **IB-05 (Medium):** input deliveries absent from payable wall.
