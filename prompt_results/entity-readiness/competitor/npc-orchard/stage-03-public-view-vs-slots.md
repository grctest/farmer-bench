# Stage 3 - Public view versus real slots

Verdict: **Partially functional**. Slots are real at the gate and queue, but orchard is individually non-marginal and its attribution is cosmetic.

## Evidence matrix

| Claim | Evidence class | Exact source |
|---|---|---|
| Seven rolling days of 5,000 bu | source-verified | `src/farmbench/engine/competitor-arena.ts:22-23`, `:125-131` |
| Booked units are the capped sum of shares | source-verified | `competitor-arena.ts:117-124`: 1,750 + 1,000 + 2,750 + 500 = 6,000 -> cap 5,000 |
| Every slot is at 100% occupancy | source-verified | `competitor-arena.ts:142` |
| The per-slot `ownerId` is round-robin, not the owner's units | source-verified | `competitor-arena.ts:135-147` |
| The summary splits the aggregate by declared share | source-verified | `competitorArenaSummary` (`:219-235`) |
| NPC bookings are added to the delivery gate | source-verified | `src/farmbench/tools/registry/logistics.ts:687-700` (`scheduleHaulBooking`), `:1355-1370` (`schedule_delivery` at `:1306`); `receivingCapacityBu` (`:136-145`); `receiving.json:4-14` |
| Within the window the farm cannot book any positive bushels | source-verified arithmetic | 5,000 NPC + any bushels > 5,000 capacity |
| Removing orchard leaves the aggregate at 5,000 | source-verified arithmetic | 6,000 - 1,000 = 5,000 (still 100%) |
| Queue quotes and idle cost include the NPC backlog | source-verified | `logistics.ts:480-499`, `:571`, postings `:1946-1961` |
| Farm reservations are mirrored and never removed on cancel | source-verified | `logistics.ts:307-328`, `:774`, `:1399`; preserve in `competitor-arena.ts:143-146` |

## Complete trace

- **Public tools**: `get_competitors`, `schedule_delivery` (`logistics.ts:1306`), `settle_elevator` (`:1414`).
- **Handler -> engine**: `competitorQueueBuForDay` (`:290-298`) reads the arena slots; `scheduleHaulBooking` refuses with `SLOT_FULL` carrying farm/NPC/capacity figures.
- **Scheduler/Night caller**: arena tick refreshes the window.
- **Persisted state and invariants**: `SharedElevatorSlotState`; `farmBookedUnits` bounded.
- **Observation/alert**: summary (`advanced-systems.ts:2800-2822`); queue readouts.
- **Ledger/NAV settlement**: queue idle cost at delivery (`logistics.ts:1946-1961`).

## Findings

- **NO-03 (High)**: saturating NPC occupancy makes npc-orchard's declared share economically invisible, and the owner label is wrong. Because the other three total 100%, this NPC's presence changes neither the bookable capacity nor the queue length; only the roster label changes. Fix: one normalised NPC pool with truthful per-owner attribution and a published marginal occupancy. Positive regression: removing orchard changes the booked aggregate. Negative regression: no day exceeds the receiving band.
- **NO-08 (Low)**: phantom farm reservation after a cancelled delivery. Fix: decrement on cancel. Positive regression: the slot shows only live reservations. Negative regression: the gate still reads `state.scheduled`.
