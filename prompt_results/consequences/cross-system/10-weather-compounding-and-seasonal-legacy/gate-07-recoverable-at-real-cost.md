# Gate 7 — Recoverable at real cost

Drain/repair/replant/protect/dry/cull actions are reachable, bounded and charged once with residual damage. Evidence class: **source-verified**.

| Recovery | Tool | Cost | Bounded effect | Residual |
|---|---|---|---|---|
| Repair tile | `repair_tile` work order | order cost | clears blowout, restores drainage | field history keeps the event |
| Repair burst pipe | `repair_burst_pipe` | 65,000 c unless the Night already posted | clears stamp and cost marker | repair record retained |
| Winterise | `winterise_irrigation` | 6,000 c before day 280 | prevents a burst | none (avoidance) |
| Drain field | `manage_water_ops` drainage outlet | action cost | lowers ponding | soil water history |
| Irrigate | `irrigate_field` | water right + energy | reduces water stress | rights consumed |
| Replant | `create_planting_work_order` / replant completion | seed + operations | new stand | prior failed stand remains in history; late-start fitness still applies |
| Protect crop | `manage_water_ops` frost arm | 18,000 c | survival up to 0.85 | capped, never full |
| Dry grain | `manage_storage dry_batch` | fuel + fee | lowers moisture | grade history |
| Cull livestock | `cull_livestock`, `manage_livestock sell` | transport/fees | removes stressed animal | welfare/procedure history |
| Deep rip | `create_work_order` deep_till | machine hours + fuel | reduces deepCompaction | compaction history |

## Once-only evidence

- Burst repair: the Night is the single billing authority; the tool clears the `burstCostPosted` marker so a second call cannot charge again (`infrastructure.ts:658-670`, `water-rights.ts#clearBurstFromField`).
- Tile repair: one work order per blowout; completion clears the stamp.
- Frost arm: `frostGuardActiveOn` prevents overwriting a stronger live guard.
- Drying: `dryerBatchOnceKey`.
- Replant: harvest/plant completion keyed by order id.

Residual damage persists: frost injury lowers the perennial factor until paid pruning; failed stands remain in field history; grade ladders only move down; compaction stays unless deep-tilled.

## Verdict

Gate 7 passes.
