# Stage 4 — Operating hours, slots and capacity

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `ELEVATOR_OPERATING_HOURS_PER_DAY = 10` | `src/farmbench/engine/elevator.ts:43` | source-verified |
| Hours feed queue/throughput | `src/farmbench/engine/elevator.ts:149-174,529-585` | source-verified |
| Live admission uses catalog `deliverySlots` | `src/farmbench/tools/registry/logistics.ts:625-636,1195-1206`; `markets.json:25` | source-verified |
| `get_elevator_slots` finite slots | `src/farmbench/engine/competitor-arena.ts:104-137` | source-verified |
| `buyerDispositionForMoisture` gates wet grain | `src/farmbench/engine/elevator.ts:362-487` | source-verified |

## Complete trace

- Slot report publishes capacity/booked/available; `farmBookedUnits` preserved across refresh (`competitor-arena.ts:130-133`).
- `OUT_OF_HOURS` rejection uses `deliverySlotsForDest`, not the 10-hour constant — EL-03.
- Moisture gate and grading produce real rejections/haircuts downstream.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Finite slots — yes. Double-book/caller-forged slot — guarded. Out-of-hours rejection specific and recoverable — yes (via `deliverySlots`).
- "Operating hours" as the gate — drift (EL-03).

## Findings raised here

- EL-02 (Medium), EL-03 (Low).
