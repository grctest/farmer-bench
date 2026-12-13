# Gate 3 — Progressive and bounded

Cure/dry/repair/replant time and cost are bounded, integer-settled, with no instant arbitrary reset. Evidence class: **source-verified**.

| Recovery | Time | Cost | Bound |
|---|---|---|---|
| Treatment withdrawal | ticks from start; monotone countdown | vet/product cost | `max(0, start + withdrawal − now)`; per-head cap 100 ids |
| Sprayer cleanout | one call | 4,000 c + labour 0.5 h + 200 L | one residue clear per machine per call |
| Rinsate | one per machine per day | 1,500 c, 25,000 c fine if detected (25%) | idempotent record id |
| Repair downtime | 1-4+ days | parts + labour | `repairDowntimeDays` ≥ 1 |
| Repair gain | up to 100 − condition | quote (see F11-01) | `conditionGainApplied` clamped |
| Drying | batch hours | fuel + fee | `MAX_DRYER_BUSHELS_PER_CALL`; dry-matter conservation |
| Replant | planting window | seed + ops | planting-day fitness applies; no window refund |
| Cull | one action | fees/transport | largest-remainder apportionment |
| Perennial removal | one action | salvage minus same-year charge | no capital refund on establishment-year harvest |
| Residue NAV | per persisted result | ±100/−500 per lot, cap ±10,000 | `RESIDUE_NAV_BUCKET_CAP_CENTS` |

Every quantity is integer cents or a bounded float clamped by a published constant. No recovery sets a field to a "pristine" default: repair keeps hours, treatment keeps history, drying keeps grade history, replant keeps field history.

## Verdict

Gate 3 passes for boundedness. The repair *cost* bound is degenerate at low condition (F11-01), which is a pricing issue, not an unbounded magnitude.
