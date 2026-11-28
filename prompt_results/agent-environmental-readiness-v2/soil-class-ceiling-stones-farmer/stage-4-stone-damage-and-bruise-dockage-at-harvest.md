# Stage 4 — Stone damage and bruise dockage at harvest

Stones must damage work and dock harvest quality.

**Design intent:** `lat.md/enterprise-economics.md#Varieties and soil grading` lists stones as a grading drag; `lat.md/tool-catalog.md#Field and animals` lists work orders.

**What works (source-verified):** `stoneDamageProbability` and `stoneQualityFactor` (`soil-grading.ts`) are applied through `soilGradingQualityFactor` (`:459`), which reaches harvest settlement at `crop-completion.ts:1742`; `field.stoneLoad` is read in observation (`observe.ts:2389`), and `stone_pick` is a work-order operation that reduces it (`registry-work-orders.ts:351`).

**What is broken (source-verified, Low):** there is no dedicated `pick_stones`/`stone_pick` tool — only the generic work-order operation (`registry-work-orders.ts:351`). The old L-1 observation/ceiling part is resolved; the tool-alias part is not (F-4). **Fix:** add a `pick_stones` alias tool or document `start_work_order{operation:'stone_pick'}` in `lat.md/tool-catalog.md`.

**Verdict:** stone damage and dockage are real; picking is reachable only generically.
