# Stage 4 — Operating hours, slots and capacity

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `ELEVATOR_OPERATING_HOURS_PER_DAY=10` | `src/farmbench/engine/elevator.ts:43` | source-verified |
| `ELEVATOR_HANDLING_CENTS_PER_BU=3` | `src/farmbench/engine/elevator.ts:53` | source-verified |
| `OUT_OF_HOURS` from catalog deliverySlots | `src/farmbench/tools/registry/logistics.ts:241-260,628-636,1195-1206` | source-verified |
| `buyerDispositionForMoisture` alias | `src/farmbench/engine/elevator.ts:487` | source-verified |
| Slot report | `src/farmbench/tools/registry/foundation.ts:729-748` | source-verified |

## Complete trace

- Hours feed queue throughput/cost; live admission uses `deliveryWithinHours(clock.phase, deliverySlots)` with `OUT_OF_HOURS`.
- Handling fee is posted on haul completion (`crop-haul.ts:157`) and published in `observe-views.ts:1226`, not inside `settle_elevator`.
- Moisture gate enforced in `settle_elevator` via `assertLotSaleable` and in co-op delivery via severe-moisture check.

## §3 specific checks

- The 10-hour constant is not itself the admission gate (EL-03).
- Slot cannot be double-booked by the same farm day (`SLOT_FULL`); NPC booked units are aggregate (EL-02).
- Out-of-hours delivery is rejected with a specific recoverable code before state mutation.

## Findings raised here

- EL-02 (Medium)
- EL-03 (Low)
