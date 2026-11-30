# Gate 04 — Propagating

Gate 4 requires that a refusal reaches sibling lots, buyers, processor capacity, elevator tickets, collateral and NAV through real callers.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Sibling lots | A refusal reaches sibling lots in the same bin and herd | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Other buyers | A suspension pushes volume to a standing-discounted buyer | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` |
| Processor queue | A refusal reaches processor capacity and the ticket stream | `src/farmbench/engine/livestock-processing.ts#processorCapacityGate` |
| Elevator tickets | A downgrade reaches the elevator ticket stream | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Custom work | A missed window reaches custom-work evidence and liability | `src/farmbench/engine/finance.ts#recordCustomWorkSale` |
| Collateral | A lien reaches borrowing base and eligible collateral | `src/farmbench/engine/lender.ts#eligibleCollateralCents` |
| Honey hold | A held honey lot stays blocked after early bottling | `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` |
| Fish lien | A liened fish lot is blocked at sale | `src/farmbench/engine/lender.ts#fishLienSaleGuard` |
| Head/value | A downgraded herd follows head and value removal | `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` |
| NAV | All refusals settle into shared NAV | `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Pass

Evidence class: source-verified
