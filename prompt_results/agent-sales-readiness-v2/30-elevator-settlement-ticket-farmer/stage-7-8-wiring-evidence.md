# Stage 7-8 - Tool wiring and settlement evidence

Is `settle_elevator` exposed and settled through the dispatcher, and does a fixed-seed year show value landing?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Registry entry | logistics.ts:1367-1375 (`settle_elevator`, domain logistics, order 54, phase M/A/E) | source-verified | Exactly one |
| Haul prerequisite | logistics.ts:1463-1500 returns `NOT_AT_ELEVATOR` with `enablingTool: 'haul_load'`, `nextTool: 'activate_work_order'`, queue position | source-verified | Reachable guidance |
| Replay guard | logistics.ts:1397-1429 (`elevatorSettlementTicketId`, `ALREADY_SETTLED`) | source-verified | Idempotent |
| Lien / standing / hold gates | logistics.ts:1437-1462, 1512-1525; food-safety via `assertLotSaleable` | source-verified | Fail-closed |
| Caller price ignored | logistics.ts:1543-1550, echoed 2050 | source-verified | No caller mark |
| Cash posting | 1868-1925 | source-verified | Real |
| 365-day evidence | not re-probed | - | **Not re-probed** |

## Trace

An agent reaches settlement only after the lot is at an elevator (`storageStructureId === 'elevator'`), which requires `haul_load`; the rejection is specific and actionable. The ticket nets to cash and is persisted once per state-derived ticket id.

## What is broken/missing

Runtime 365-day settlement is not re-probed. A fixed-seed probe should haul a lot, call `settle_elevator`, and assert `cashDelta == ticket.netCents` and that a repeated call returns `ALREADY_SETTLED`.
