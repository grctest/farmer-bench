# Stage 4 - Settlement

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `settle_elevator` (1406) and `sell_spot` (markets) registered |
| Reachable | Pass - M/A/E; lot hauled to elevator for settle; E for spot |
| Executed | Pass (source) - one ticket per payment |
| Effective | Pass (source) - engine price, grade, moisture disposition and defect reveal |
| Observable/recoverable | Pass - `NOT_AT_ELEVATOR`; ticket lines |
| Settled/durable | Pass (source) - settlement ticket id is the replay key |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Settlement ticket id is state-derived and a retry is refused | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` | SV |
| Ticket prices the load from one authority | `#buildSettlementTicket` | SV |
| Reputation applies once per ticket | `#applyReputationTermsToSettlement` (guarded by `reputationAlreadyApplied`) | SV |
| Moisture disposition is engine-derived | `#elevatorMoistureDisposition` | SV |
| Inspection defects are revealed by the engine | `#inspectionDefectReveal` | SV |
| The no-lot calculator is advisory | `#elevatorSettlementCents` (published legacy formula) | SV |
| Spot sale prices the graded lot by id | `src/farmbench/engine/markets.ts#sellSpotLot` | SV |
| Shared outlet gates (lien, unit) apply | `src/farmbench/engine/lender.ts#lienSaleGuard`; `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | SV |

## Trace

- Tools: `settle_elevator` (M/A/E), `sell_spot` (E).
- Availability: lot at elevator + scale ticket for settle; evening spot.
- Handler mutation: inventory removal, cash/receivable posting.
- Night: delivery windows and misses.
- Persisted state: ticket rows, lot reductions.
- Observation: settlement lines.
- Ledger/NAV: one posting per ticket.
- Rejection/recovery: duplicate settlement refused before ledger write.

## Notes

`settle_elevator` without a lot is a calculator, not a sale.
