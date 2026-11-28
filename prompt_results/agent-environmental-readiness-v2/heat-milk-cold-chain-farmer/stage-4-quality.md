# Stage 4 — Quality (heat–milk cold chain)

## Intent

`lat.md/enterprise-economics.md` and `lat.md/livestock.md` describe quality discounts on milk. The audit lens asks whether warm/dumped milk is actually scored and whether the agent can tell a grade downgrade from a temperature loss.

## Verified implementation

- `milkGrade` (`engine/dairy-operations.ts:432-455`) is a **label over one priced multiplier**: it calls `milkComponentPricing({fatPct, proteinPct, scc})` and returns `premium | standard | utility` with `multiplier: netMultiplier`. It explicitly applies "no second discount". `source-verified`.
- Heat loss is handled on a **different** seam: `tankDumpShare` removes units (`livestock-tick-helpers.ts:516,533`) and `milkSpoilageShare` (`dairy-operations.ts:397-413`) discounts held milk by warmth × uncollected hours at sale (`registry-livestock-sales.ts:1021-1025`). `source-verified`.
- Settlement exposes both: `registry-livestock-sales.ts:1286-1291` publishes `milkSpoilageShare`, `milkGrade` and `tankDumpShare` on the sale result. `source-verified`.

## Verdict

**Works mechanically; documentation is the gap.** There is no single "quality discount" number that combines grade and cold-chain loss. An agent reading docs that equate quality with a grade label will under-count the temperature loss. This is finding **F5** (LOW): state the split in `lat.md/livestock.md#Dairy and processing`, or fold both into `milkComponentPricing` under one authority. No runtime behaviour is broken.
