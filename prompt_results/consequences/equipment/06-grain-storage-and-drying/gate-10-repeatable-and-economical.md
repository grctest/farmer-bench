# Gate 10 — Repeatable and economical

**Gate verdict: PARTIAL.** The storage/drying loop terminates and guards fail closed; unreachable cleanup and dryer service leave permanent failure states.

## Repeatability (source-derived)

- Drying batches are bounded per call and persisted; a second season can dry again.
- Storage lots persist across the year; a failed structure can be repaired through `repair_infrastructure_asset`.
- Guard paths fail closed: capacity, failed structure, non-grain profile, unsafe mix, no dryer fuel/cash, dust refusal at entry.
- No unbounded loop found in the storage, drying or infrastructure Night paths.

## Economics

| Item | Effect | Source |
|---|---|---|
| Opening hopper bin | 1,000 bu, condition 70, 800,000c | scenario |
| Bin prep | 2,500c + 2 owner hours, halves spoilage for 180 days | storage-logistics |
| Bait | 4,000c, 90-day fresh stamp | storage-logistics |
| Drying fee | catalog handling rate per bu | storage tool |
| Drying fuel | `0.02 gal/bu/point` at delivered diesel price | calibrated-livestock, machinery |
| Commercial drying | base + per-point + handling | [[src/farmbench/engine/drying.ts#commercialDryingFeeCents]] |
| Explosion | 5–25 condition points, up to 10% lot loss, 25,000c liability | infrastructure-assets |
| Dust cleanup | 7,500c published but unreachable | infrastructure-assets |
| Dryer service | 15,000c published but unreachable | infrastructure-assets |

Support cost is separate from economic result. The economic result is positive for timely prep/dry and negative if dust accumulates to refusal.

## Evidence

Source-verified. Second-season execution: **not re-probed**.
