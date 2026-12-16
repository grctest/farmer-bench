# Stage 10 - Sale economics by quality grade

Verdict: **fully functional**. Evidence class: source-verified (no runtime probe).

## Gate matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `sell_spot`, `sell_direct`, elevator, contract tools |
| Reachable | pass | lot, cash bid, buyer standing, unit match |
| Executed | pass | one settlement helper prices every outlet |
| Effective | pass | grade haircut, moisture, IP premium, buyer reputation |
| Observable | pass | saleable-lot card and settlement ticket preview |
| Settled | pass | cash/inventory post once per ticket |
| Repeatable | pass | second lot settles independently |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Authoritative payable price | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified |
| Canonical grade table | `src/farmbench/engine/grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS` | source-verified |
| Elevator ticket | `src/farmbench/engine/elevator.ts#buildSettlementTicket` | source-verified |
| Ticket replay key | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` | source-verified |
| IP premium capped | `src/farmbench/engine/market-sale-paths.ts#MAX_IP_PREMIUM_CENTS_PER_BU` | source-verified |
| Caller price ignored/overridden | `src/farmbench/engine/markets.ts#sellSpotLot` | source-verified |
| Spot reference 460c/bu | `corn.json` base_price | source-verified |

## Findings

None open at this stage beyond CR-01 provenance.
