# Stage 5 - Settlement

Delivery must consume capacity once, post freight and proceeds once, and NAV must count the lot once.

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Booking is consumed once by the haul | Pass | source-verified | `haul_load` removes booked bushels after the work order exists (`logistics.ts:1155-1177`) |
| Haul requires a covering same-day booking | Pass | source-verified | `:1078-1096` returns `SLOT_REQUIRED` |
| Freight is priced from state | Pass | source-verified | `haulDistanceKm` + `freightCostCents` (`:1097-1109`), insufficient cash refused |
| Settlement posts once | Pass | source-verified | Ticket id derived from lot/year/day/work order; replay returns `ALREADY_SETTLED` (`:1441-1473`) |
| Settlement ticket is a pure derived document | Pass | source-verified | `src/farmbench/engine/elevator.ts#buildSettlementTicket`; matrix preview uses the same builder (`logistics.ts:882-922`) |
| NAV counts the lot once | Pass | source-verified | The lot is inventory until settlement; `src/farmbench/engine/scoring.ts#computeNav` sums inventory values (`scoring.ts:805-813`) and settlement removes it while posting cash |
| Buyer terms are state-derived | Pass | source-verified | `engineBuyerTermsOverrides` / `deriveBuyerTerms` (`:330-391`); caller price keys are ignored (`lat.md/marketing-channels.md#Elevator and freight`) |

## Full trace

- **Public tool:** `haul_load`, `settle_elevator`.
- **Handler:** haul (`:1000-1190`); settlement (`:1414-1700+`).
- **Mutation:** scheduled booking consumed; inventory lot moved/settled; ledger posted.
- **Night caller:** haul work-order completion (`src/farmbench/engine/crop-haul.ts`), pickup settlement in `src/farmbench/engine/market-system.ts`.
- **Observation:** settlement receipt and `elevator.settlements` history.
- **Ledger effect:** freight expense at haul; cash/sales at settlement.
- **Source symbols:** `buildSettlementTicket`, `elevatorSettlementTicketId`, `settleDueProcessing`.
- **Evidence class:** source-verified.

## Analysis

The settlement side is the strongest leg: one booking is consumed by one haul, freight is state-priced, and the settlement receipt is guarded by a state-derived ticket id that also catches an echoed receipt id. NAV sees the lot as inventory until it leaves, so there is no double count.

## Stage findings

None.
