# Stage 5-6 - Ticket build and settlement cents

Is `buildSettlementTicket` called by the settle tool with the real lot, and does `elevatorSettlementCents` match what is posted?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ticket builder | `buildSettlementTicket` [[src/farmbench/engine/elevator.ts#buildSettlementTicket]] (elevator.ts:916-1015) | source-verified | Line-item net = sum of lines |
| Live caller (settlement) | logistics.ts:1942 (`buildSettlementTicket(settlementTicketInput)`) | source-verified | Real lot fields |
| Live caller (matrix preview) | logistics.ts:866 | source-verified | Preview |
| Ticket inputs | logistics.ts:1930-1941 (quantity, price, cert premium, shrink, drying, grade, cracked, mixing, inspection, queue) | source-verified | Real |
| Cash posted | `sellSpotLot` logistics.ts:1868-1879; dockage/queue adjustments 1880-1925 | source-verified | Real |
| Reconciliation | logistics.ts:1944-1967 `settlementCashReconciliation`; mismatch returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state | source-verified | Fail-closed |
| Published calculator | `elevatorSettlementCents` [[src/farmbench/engine/elevator.ts#elevatorSettlementCents]] (elevator.ts:298-313) | source-verified | **No internal caller** |
| Documented as legacy | [[src/farmbench/validity/authority-map.ts]] line 42 | committed-artifact | Known |

## Trace

- The ticket is built from the real lot's `quantity`, `settlement.paidQuantityBu`, `effectiveGrade`, moisture spread, cracked share and reveal dockage. It is not fabricated.
- `settlementCents = settlementTicket.netCents` (1943) and the handler refuses to post unless `netCents` equals the cash delta (1948-1966).
- `elevatorSettlementCents` is exported publicly (engine-markets.ts:38) but is never called inside the engine: the numeric overload is the legacy formula and the ticket overload just delegates to `buildSettlementTicket`. The live path calls `buildSettlementTicket` directly, so the calculator is advisory and can drift from the live ticket inputs.

## What is broken/missing

- `elevatorSettlementCents` has no live caller (E30-2, Low; documented legacy).
- The advertised mycotoxin dockage never reaches the ticket or cash (E30-4, High): `suspect` is computed at 1678 and only echoed at 2076; `mycotoxinDockageCents` is absent from the ticket input (1930-1941).
