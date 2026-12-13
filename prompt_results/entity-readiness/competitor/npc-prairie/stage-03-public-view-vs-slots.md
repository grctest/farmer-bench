# Stage 3 - Public view versus real slots

Verdict: **Partially functional**. Slots are real at the gate and queue; the individual NPC is not observable, and its largest-share status changes nothing while present.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Seven rolling days of 5,000 bu | source-verified | `src/farmbench/engine/competitor-arena.ts:22-23`, `:125-131` |
| Booked units are the capped sum of shares | source-verified | `competitor-arena.ts:117-124`: 1,750 + 1,000 + 2,750 + 500 = 6,000 -> 5,000 |
| Every slot is at 100% occupancy | source-verified | `competitor-arena.ts:142` |
| Per-slot `ownerId` is round-robin | source-verified | `competitor-arena.ts:135-147` |
| The summary splits the aggregate by declared share | source-verified | `competitorArenaSummary` (`:219-235`) |
| NPC bookings count in the delivery gate | source-verified | `src/farmbench/tools/registry/logistics.ts:687-700`, `:1355-1370`; `receivingCapacityBu` (`:136-145`); `receiving.json:4-14` |
| Within the window no positive farm delivery can be booked | source-verified arithmetic | 5,000 NPC + bushels > 5,000 |
| Removing prairie would drop the aggregate to 3,250 | source-verified arithmetic | 6,000 - 2,750 = 3,250 |
| Queue quotes and idle cost include the NPC backlog | source-verified | `logistics.ts:480-499`, `:571`, `:1946-1961` |
| Farm reservations are mirrored and never removed on cancel | source-verified | `logistics.ts:307-328`, `:774`, `:1399`; `competitor-arena.ts:143-146` |

## Complete trace

- **Public tools**: `get_competitors`, `schedule_delivery` (`logistics.ts:1306`), `settle_elevator` (`:1414`).
- **Handler -> engine**: `competitorQueueBuForDay` (`:290-298`); `scheduleHaulBooking` refuses with `SLOT_FULL` carrying farm/NPC/capacity.
- **Scheduler/Night caller**: arena tick refreshes the window.
- **Persisted state and invariants**: `SharedElevatorSlotState`; bounded farm reservation.
- **Observation/alert**: summary (`advanced-systems.ts:2800-2822`); queue readouts.
- **Ledger/NAV settlement**: queue idle cost at delivery (`logistics.ts:1946-1961`).

## Findings

- **NP-03 (High)**: saturation hides even the dominant NPC. With all four present the aggregate is capped, so prairie's 2,750 bu is not distinguishable from any other share; the owner label is round-robin. The marginal arithmetic (removal -> 3,250) proves the share only matters counterfactually. Fix: normalise the NPC pool, attribute truthfully, publish marginal occupancy. Positive regression: the four NPCs leave some bookable capacity. Negative regression: no day exceeds capacity.
- **NP-08 (Low)**: phantom farm reservation after cancellation. Fix: decrement on cancel. Positive regression: slots show only live reservations. Negative regression: the gate still reads `state.scheduled`.
