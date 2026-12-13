# Gate 7 — Recoverable at real cost

**Gate verdict: PARTIAL.** Split loads, repair, refuel and a second truck are reachable; trailer cleaning and spill containment are not; freight is not recoverable after refusal or cancellation.

## Recovery comparison (source-verified)

| Recovery | Tool | Cost | Bounded effect | Once guard |
|---|---|---|---|---|
| Split load | `haul_load {bushels}` again | second freight | moves remaining grain | lot reservation prevents overlap |
| Wait for thaw | `advance_one_day` | time | axle limit lifts after April | n/a |
| Repair/refuel | `repair_machine`, `refuel` | quote / fuel price | bounded | repair once-key |
| Service | `schedule_maintenance` | `2% value + 12,000c` | full condition, clears downtime | clock reset |
| Second truck | `buy_machine`/`lease_machine` | 4,500,000c / 101,250c month | independent slot | duplicate check |
| Rebook delivery | `schedule_delivery` | booking cost | new slot | booking id |
| Clean trailer bed | **`clean_trailer_bed` missing** | n/a | n/a | n/a |
| Contain haul spill | **no action** | n/a | n/a | n/a |
| Custom haul | `hire_contractor` | pool rate | parallel capacity | booking window |

## Bypass check

- Freight is posted in `haul_load` before completion. If the haul is cancelled or the completion refuses (pest gate / carryover), no reversal is posted: `reverseWorkOrderCosts` is called only for a blocked bale, and the freight memo (`Haul freight: <id> to <dest>`) is not the `<id> costs` memo it reverses.
- Caller payload/price labels cannot raise the gate: the load gate reads the catalog row and calibrated constants.
- The received-lot id is deterministic, so a duplicate completion cannot mint a second receipt or fee.
- Repair is once-keyed.

## Evidence

Source-verified; integer cents.
