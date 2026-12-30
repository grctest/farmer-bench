# 03 — Grade multiplier: is the egg grade consumed by the sale path?

Docs: `lat.md/enterprise-economics.md#Chains and sale paths`.
Source: `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier` (line 930), `#qualityAdjustedPriceCents` (line 438), `#settledLotPriceCents` (line 645), `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (lines 742–770, 1330–1360).

## What works

The persisted egg lot grade is consumed, and a caller cannot upgrade it.

- `sellLivestockProduct` builds `settledLotGrade` from the lot's persisted `grade`/`qualityGrade` (line 748–766), passes it with the catalog base (`livestockProductBaseQuoteCents`, 320 c/dozen) to `settledLotPriceCents`, which resolves the grade through `qualityAdjustedPriceCents` → `gradeDiscountRate` from the canonical `GRADE_DISCOUNTS` table.
- Canonical egg grade ladder: `A` 0 %, `free-range A` 0 %, `B` 10 %, `C` 28 %, `contaminated` falls to the quarantine gate.
- Runtime (seed 1, 78-egg lot, same state):
  - grade A → `gradeDiscountRate 0` → `priceCentsPerUnit 320`, revenue 2,165 c;
  - grade B → `productQualityMultiplier 0.54` (0.9 grade × 0.6 shell), revenue 1,169 c;
  - grade C → `productQualityMultiplier 0.359`, revenue 778 c.
- Caller grade attestation is ignored: on a B lot, `sell_product {grade: 'free-range A'}` returned `OK`, revenue 1,169 c, `eggShellQualityMultiplier 0.6`, `ignoredCallerArgs: ['grade']`.

## What is broken or missing

- **Double discount for the same shell signal.** A `B` lot pays `gradeMultiplier('B') = 0.9` *and* `eggLotShellMultiplier('B') = 0.6` *and* the flock-mean `/100` factor (`eggShellQualityMultiplier`). The documented look says B earns 0.90; the actual payable is 0.54 (or lower if the flock mean is below 80). Same for C: 0.72 × 0.5 = 0.36. This is not documented anywhere in `lat.md`.
- **`'free-range A'` is a custom label in the canonical table.** It is present with a 0 % haircut (`grade-discounts.ts`), so the range grade is price-neutral; the 12 % range premium is carried separately by `eggHousingPremiumMultiplier`, not by the grade. Agents comparing grade strings will wrongly expect a free-range A to be worth more than A at the grade layer.
- **A `contaminated` egg lot cannot be sold cleanly through the public tool.** `eggLotGrade`/`eggChoreGrade` stamp `grade: 'contaminated'` + `quarantined: true` when floor-egg contamination is present (`species-husbandry.ts`, `registry-livestock.ts:2016`), and `livestockSaleGate` returns the code `LOT_QUARANTINED` (`src/farmbench/engine/livestock-sale-gate.ts:169-180`). `LOT_QUARANTINED` is not in the registered `ToolResultCode` set (`src/farmbench/tools/tool-codes.ts`), so `invokeTool` rejects the call as a harness fault:
  - Runtime (seed 1): leaving eggs uncollected 3 days produced `floorEggContaminationPct 5.673`, a `contaminated`/`quarantined` lot, and `sell_product` returned `HARNESS_ERROR` → `"tool sell_product returned unregistered result code LOT_QUARANTINED"`.
  - The same `FEED_SAFETY_HOLD` code from the same gate is unregistered too.
- **No discard/disposal path is advertised for a contaminated egg lot** in the sale refusal, so an agent that lets eggs sit >2 days hits a harness error with no clear recovery (the contamination flag is cleared only by the next collect/draw of `CLEARED_FLOOR_EGG_STATE`).

## Fix: exact symbols

1. Add `LOT_QUARANTINED` and `FEED_SAFETY_HOLD` to `ToolResultCode` in `src/farmbench/tools/tool-codes.ts` (near the `SALE_REQUIRES_LIEN_RELEASE` / `GRADE_*` codes). Regression: `sell_product` on a quarantined egg lot returns a registered refusal and does not trip the dispatcher harness-fault path (`dispatcher.ts:1615`).
2. In `registry-livestock-sales.ts#eggShellQualityMultiplier`, stop double-applying the lot grade: either drop `eggLotShellMultiplier` (the canonical `gradeMultiplier` already handles A/B/C) or stop passing the grade into `qualityAdjustedPriceCents` for eggs. Keep one multiplication per signal.
3. In the `LOT_QUARANTINED` refusal, return `enablingTool` + a real cleanup action (e.g. `manage_livestock action=collect` after clearing, or a disposal tool) so the agent is not left on a dead end.
4. Document the actual (`0.54`/`0.36`) egg grade ladder in `lat.md/enterprise-economics.md`, or align the table.
