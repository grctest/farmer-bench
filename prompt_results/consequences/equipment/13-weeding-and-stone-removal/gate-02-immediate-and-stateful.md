# Gate 2 - Immediate and stateful

First material effect changes persisted implement condition, field stone load,
weed seedbank/stage, crop injury, compaction or liability.

## First persisted mutations (source-verified)

| Trigger | First mutation |
|---|---|
| Stone-pick completion | `stoneLoad` -1 (bounded 0..3); 3% yield-potential trample on a young stand; compaction +0.05 saturated / +0.03 frozen; notice |
| Weed completion (allowed) | `weedSeedbank` scaled by `mechanicalSeedbankAfter`; `sprayDamage` + timing injury; `weedResistance` stamp; notices |
| Weed completion (rejected tool) | seedbank rises (seed spread) and stand damage booked; `WEED_TOOL_REJECTED` notice |
| Zoned weed | `weedSeedbank` x zoneFactor(0.5, fraction) only |
| Zoned stone pick | final zone only: `stoneLoad` -1 |
| Harvest after unremoved stones | stone dockage on lot; seeded harvester repair + condition loss |
| Machinery work | condition/wear/fuel persist |

## Verdict

Whole-field paths are stateful. Zoned paths persist only a subset (F2).
