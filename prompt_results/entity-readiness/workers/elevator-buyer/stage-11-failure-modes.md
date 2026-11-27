# Stage 11 — Failure modes

Scope: wet-lot rejection, lost/double-booked slot, out-of-hours delivery, excessive dock/grade haircut, replayed ticket, missing named buyer ID — and whether each fails safely with a public recovery path.

| Failure | Source-verified reality | Safe-fail / recovery | Finding |
|---|---|---|---|
| Wet lot rejection | `sell_spot` returns `ELEVATOR_REJECTED` with `dry_batch` hint (`markets-tool-sell-spot.ts:304-327`); `settle_elevator` has **no** severe-moisture gate and still settles (`logistics.ts:1081-1295`). | Rejection path returns unchanged state; recovery via `manage_storage action=dry_batch` is advertised only on the `sell_spot` path. | `EB-01` (High) |
| Lost / double-booked slot | `schedule_delivery`/`scheduleHaulBooking` check `bookedDeliveryBu` against 5,000 bu and return `SLOT_FULL` with `nextAvailableDay` (`logistics.ts:444-456,888-913`); `haul_load` returns `SLOT_REQUIRED` (`:689-701`). Farm bookings are consumed FIFO (`:721-741`). | No cash mint; slot cannot be double-booked in `state.scheduled`. But NPC 40% occupancy is separate and slot rows regenerate each tick. | `EB-05` (Medium) |
| Out-of-hours delivery | No hour-level clock; catalog `delivery_slots:["morning","afternoon"]` (`markets.json:25`) is enforced only for forward contracts (`markets.ts:329-354`); spot booking accepts any phase `M/A/E`. | No specific `OUT_OF_HOURS` code; evening bookings settle. | `EB-04` (Medium) |
| Excessive dock / grade haircut | `gradeDiscountFromPriceCents` (`market-sale-paths.ts:48-54`), `crackedGrainDockageCents`, `binMixingDockageCents`, `inspectionDefectReveal` (`elevator.ts:304-344,629-687`) all bounded; `settledLotPriceCents` floors price at 1c. | Haircuts reduce cash only; no caller override (`logistics.ts:1437-1442`). No finding beyond observability (`EB-06`). | — |
| Replayed ticket | No ticket ID persisted; `settlementTicket` exists only in the tool result (`logistics.ts:1378-1381,1490-1491`); `settlementCashReconciliation` uncalled (`elevator.ts:958`); only lot consumption limits repeats. | A partial-quantity settlement leaves the lot at `storageStructureId:'elevator'`, so another call can settle the remainder (legitimate bushels, but no dedup key). No `ALREADY_SETTLED` guard. | `EB-02` (High) |
| Missing named buyer ID | `COUNTERPARTY.elevator='elevator'` (`reputation.ts:18-28`); catalog has no buyer-staff entity; negotiation defaults to `'buyer'` (`advanced-systems.ts:347`). | Abstract key is recoverable via `get_reputation`; no concrete person to address. | `EB-03` (High) |

## Full trace (common failure path)

`TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher validation/normalization → `invokeTool` → guard in handler (`UNKNOWN_LOT`, `NOT_AT_ELEVATOR`, `SLOT_FULL`, `BUYER_SUSPENDED`, `ELEVATOR_REJECTED`, `DELIVERY_DEFERRED`) → unchanged `state` returned → observation/explicit enabling tool suggests recovery → no ledger/NAV post → `assertStateInvariants` confirms no corruption.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | Guards are in registered handlers. |
| Reachable | Pass | Guard paths reachable with valid tool calls. |
| Executed | Pass | Guards return before mutation. |
| Effective | **Partial** | Two named failure modes (wet-lot rejection at elevator settlement, out-of-hours) are not enforced; replay has no dedup key. |
| Observable + recoverable | **Partial** | `NOT_AT_ELEVATOR` lacks structured `enablingTool` (`EB-07`, Low/Medium); out-of-hours has no recovery code. |
| Settled + durable | **Partial** | No cash mint on guard paths; replay durability gap (`EB-02`). |
| Repeatable + economical | Pass (source) | Guard paths are deterministic; no runtime re-probe. |

Stage verdict: **Partially functional**.
