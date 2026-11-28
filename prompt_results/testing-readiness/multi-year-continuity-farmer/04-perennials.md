# 04 — Perennials and bearing

**Docs:** `lat.md/crops.md#Orchard and perennial husbandry`, `#Rotation memory`. **Source:** `engine/perennial-blocks.ts#perennialBlockFactor`, `#recordBlockYield`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Juvenile → bearing transition | `perennialBlockFactor` derives from block age across years | guarded |
| `recordBlockYield` history accumulates | bounded history persisted on the block | guarded |
| Rotation memory across years | kept in state, not reset by `clockAtTick` | guarded |

## Verdict

**HELD.** Both cited symbols present in `perennial-blocks.ts`; no reset at the year boundary found in source. A 2–3 year runtime observation was not executed (no `bun`).
