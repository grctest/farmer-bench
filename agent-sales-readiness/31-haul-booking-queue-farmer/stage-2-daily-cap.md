# Stage 2 — Daily cap

The agent deliberately overbooks a day and expects a hard rejection. `ELEVATOR_DAILY_BU_CAP` is a real, single exported constant and both booking paths enforce it against booked bushels per destination/day. A fixed-seed probe confirmed `schedule_delivery` accepts exactly 5,000 bu and rejects the next bushel with `SLOT_FULL` plus `nextAvailableDay`, and `haul_load` refuses to haul more than the booking covers with `SLOT_REQUIRED`. [[lat.md/marketing-channels#Elevator and freight]]

## What works

- `ELEVATOR_DAILY_BU_CAP = 5000` is defined once at `src/farmbench/tools/registry/logistics.ts:62`. `schedule_delivery` checks `already + bushels > ELEVATOR_DAILY_BU_CAP + 1e-9` (`:509`) using `bookedDeliveryBu` (`:170-185`), and on overflow scans eight forward days for `nextAvailableDay` (`:510-522`) before returning `SLOT_FULL` with `booked` and `capacityBu` (`:523-535`).
- The `scheduleHaulBooking` helper used by `sell_spot` applies the same cap (`:226-239`) with the identical error shape, so booking via either path is bounded.
- `haul_load` does not re-check the cap directly but requires `bookedDeliveryBu(state, dest, today, year) >= bushels` (`:345-363`); because a destination can hold at most 5,000 booked bu, a 5,001 bu haul is necessarily refused with `SLOT_REQUIRED`. This is a real gate, not a notice.
- The cap constant is genuinely the live limit: grep across `src/` and `tests/` finds it only at `logistics.ts:62,227,236,509,517,531`. No other capacity path overrides it.

## What is broken or missing for an AI agent

- The cap is enforced per **`dest` string**, and the default `dest` for `schedule_delivery` is `'elevator'` (`:487`) while ranking emits `spot_elevator`/`coop_contract`. Booking 5,000 under each id is legal because `bookedDeliveryBu` keys on exact `productId === dest` (`:176-184`), so a naive agent can accidentally hold 5,000 bu at three "destinations" that all funnel into the same `ELEVATOR_RECEIVING_STRUCTURE_ID = 'elevator'` lot (`src/farmbench/engine/state/invariants.ts:368`) — the cap is per label, not per physical elevator (F-02/F-05).
- The rejection tells the agent `nextAvailableDay` only in `schedule_delivery`; `scheduleHaulBooking` and the `SLOT_REQUIRED` branch of `haul_load` do not, so a haul-side overbook gives no recovery hint (`:227-239`, `:351-363`).
- No observation surfaces remaining slots, so the cap is only discoverable by spending tool calls on rejected bookings (Stage 1).

## How to fix

- Canonicalize destination ids once (map `spot_elevator`/`elevator`/catalog ids to the receiving-structure id) inside both `bookedDeliveryBu` and `buildObservation`, so the cap is enforced against a single receiving key rather than an arbitrary label.
- Add `nextAvailableDay` to the `SLOT_REQUIRED` result data in `haul_load` and `scheduleHaulBooking`, mirroring `schedule_delivery`.
- Publish `remainingBu` per destination in observation (Stage 1) so the cap is visible before an agent overbooks.

## Evidence

- Source: `logistics.ts:62,170-185,226-239,345-363,479-551`; `state/invariants.ts:368`.
- Fixed-seed probe (`--seed 1`, dispatcher `invokeTool`, this run): `schedule_delivery {dest:'elevator', deliveryDay:1, bushels:5000}` → `OK`; a second `schedule_delivery {..., bushels:1}` → `SLOT_FULL` with `{booked:5000, capacityBu:5000, nextAvailableDay:2}`; `haul_load {dest:'best', bushels:5000}` after that booking → `SLOT_REQUIRED` because the ranked id was `spot_elevator` (F-02), while `haul_load {dest:'elevator', bushels:5000}` → `OK`. The >booking `SLOT_REQUIRED` branch (`:351-363`) is source-verified, not separately probed. Probe ran successfully; EIO caveat in F-12.
