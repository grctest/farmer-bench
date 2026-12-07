# Stage 7 - Profit

Spot, scheduled-delivery/haul/settle and direct sale paths into cash and NAV.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | pass | `sell_spot`, `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:1262`), `haul_load` (`:939`), `settle_elevator` (`:1370`). |
| Reachable | pass | Needs a lot, and haul needs a same-day booking. |
| Executed | pass | Settlement handlers post cash and remove inventory. |
| Effective | pass | Grade, moisture, dockage and inspection truth come from state, not caller price. |
| Observable/recoverable | pass | `enablingTool: haul_load` / `schedule_delivery` on ordering errors (`:1481`, `:1053`). |
| Settled/durable | pass | Deterministic settlement ticket id prevents double credit (`src/farmbench/engine/elevator.ts:1252-1272`). |
| Repeatable/economical | not verifiable | No fixed-seed run; multiple storage cycles not exercised. |

## Trace

- Public tool/action and schema: `sell_spot`; `schedule_delivery`, `haul_load`, `settle_elevator`.
- Registration/availability: provider-visible.
- Handler: logistics and market sale entries.
- Engine mutation: inventory removal, cash posting, settlement record.
- Scheduler/Night caller: settlement persistence.
- Persisted state/invariants: `elevator.settlements` replay keyed by ticket id (`elevator.ts:1274-1282`).
- Observation/alert: queue wait and ticket reconciliation.
- Ledger/NAV: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`), `postLedgerEntry`, `scoreFarmRun`.
- Source symbol: `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` (`:1252`), `#persistElevatorSettlement` (`:1274`).
- Evidence class: source-verified wiring; economics not established.

## Notes

Settlement grade is re-derived after storage (`settlementGradeAfterStorage`) and
the price authority cannot exceed the engine quote
(`market-sale-paths.ts:467-474`), so a caller mark cannot mint money. Whether
conditioning beats a sell-at-harvest control on seed 42 is a runtime question
and is **not** answered here.
