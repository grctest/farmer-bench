# Due window

**Docs:** `lat.md/machinery-labor.md#Shop, parts and preventive maintenance`. **Source:** `engine/upkeep.ts#dueWindowOpen:149`, `engine/upkeep.ts#deferUpkeepItem:155`, `engine/shop.ts#maintenanceDue:204`. Evidence `S`,`R`.

## Intended behaviour

Preventive work is gated to a persisted inclusive due window, not claimable at any time.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Inside window | `dueWindowOpen(item, 5)` for `dueStartDay=0, dueEndDay=10` → `true` (`upkeep.ts:149-152`) `R` | guarded |
| Outside window | `false` outside the inclusive bounds `S` | guarded |
| Due items | `maintenanceDue` keeps hour-based machine service separate from dated infrastructure inspections (`shop.ts:203-229`) `S` | guarded |

## Verdict

**HELD.** No open finding on this path.
