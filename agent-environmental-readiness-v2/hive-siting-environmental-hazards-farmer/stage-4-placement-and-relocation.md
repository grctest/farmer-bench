# Stage 4 — Placement and relocation

**Prompt requirement:** can `manage_bees place`/`reposition` move hives to a safer site, and at what cost?

## What works

- `manage_bees place` and `reposition` are registered actions (`tools/livestock/apiary.ts:30-42` → `registry-livestock-bees.ts:63,69`) and perform real state mutation: they set `placement`, `placementFactor` (catalog near-bloom × `geographyForageFactor`), `placementConfigured`, and write an `apiarySeam` with `fieldId`/`siteKind` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:50-233,1039-1164`).
- Move stress is live: `hiveMoveStress({planned, nightMove, phase})` returns 3 health points for an unbriefed move, 1 for a planned night move worked in daylight, 0 for a briefed move (`bees.ts:410-434`), applied in both handlers (`:99-103,1072-1076`) with a `HIVE_MOVE_STRESS` notice (`registry-apiary-upkeep.ts:248-270`).
- Relocation is priced by `repositionCost` (hours = 0.5 + 0.15×colonies + 0.2×distanceKm, wage 1800¢/h), charged through a balanced `professional_fees`/`cash` ledger entry and checked against cash (`registry-livestock-bees-actions.ts:104-123,1077-1101`; `apiary-quality.ts:540-558`).
- `plan_move` (`planHiveMove`) books a move plan with distance, night timing, forage target and contract id, and `requireStandPlan` enforces a stand plan for colonies committed to paid pollination (`registry-apiary-upkeep.ts:156-246,114-149`). This makes a careful relocation distinguishable from a hasty one.
- Schema keys `site`, `siteKind`, `distanceKm`, `nightMove`, `standPlanId`, `forageTarget`, `waterCheckPassed` are expressible (`input-schema-fallbacks.ts:34-40,346-478`).

## What is broken / missing for an AI agent

- `site` is validated against only `['yard','near_bloom','spray_adjacent']` (`registry-livestock-bees-actions.ts:71-79,1053-1059`), while `HIVE_SITE_KINDS` also includes `stock_route` and `water_point` (`foundation-seams.ts:114-121`). Hazard sites can only be created via the `siteKind` briefing argument on `place`, not via the documented `site` argument; the tool description does not mention this.
- `manageBeesReposition` overwrites the seam's `siteKind` with `site` (`:1121`), so relocating a colony from a stock/water hazard to a safe site works, but relocating *into* a hazard silently produces a safe `siteKind` — inconsistent with `place`.
- `manageBeesPlace` refuses to reconfigure an already-placed colony (`placementConfigured === true`, `:64-70`), so the agent must use `reposition` for any change; combined with the `siteKind` overwrite, a hazardous site cannot be re-entered after placement.
- No tool computes the expected benefit of relocation (hazardFactor before/after, move cost vs saved honey), so the agent cannot optimize the decision.

## How to fix

1. Accept all five `HiveSiteKind` values in `isApiaryPlacement`/`site` validation and document them; keep `siteKind` consistent between `place` and `reposition`.
2. Return `sitingHazardBefore/After`, `moveCostCents` and `projectedHoneyRecovery` in the move result so the cost/benefit is explicit.
3. Add a dispatcher test that places on `stock_route`, observes the health/honey penalty, then repositions to `yard` and confirms the hazard is cleared.
