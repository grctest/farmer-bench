# Findings and fixes — Sunflowers (`sunflower`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-SUN-03 — US No.1 grade unreachable at the 28-32 lb/bu oilseed band (Medium)

**Evidence (source-verified).** `harvest.ts#harvestGrade:188` hardcodes US No.1 at `testWeight >= 58`; `crop-quality.ts#grainTestWeightBand` derives an oilseed band with max 32 for sunflower.

**Exact fix.** Give the low-test-weight band its own top-grade ladder or normalise the realised test weight.

**Positive regression scenario.** A high-quality sunflower lot at 32 lb/bu reaches its top published grade.

**Negative regression scenario.** A light lot below 28 lb/bu is docked.

### F-SUN-04 — Pounds-denominated price not runtime-probed (Low)

**Evidence (source-verified).** `sunflower.json#base_price.unit = 'lb'` (25c/lb) and 2,200 lb/ac ceiling are source-verified; `settledLotPriceCents:206` prices persisted lots per unit. No dispatcher probe was run.

**Exact fix.** Run an authorised fixed-seed playthrough and assert the pounds x cents outcome.

**Positive regression scenario.** Clean lot cash equals 2,200 lb/ac x acres x 25c less published charges.

**Negative regression scenario.** A bushel conversion yields a different value and fails the unit check.

## Resolved since the prior audit

- **F-SUN-01 — Oilseed harvest grade used the grain moisture ceiling** — closed by `engine/crop-quality.ts#grainMoistureBandsForCrop:1812-1813,1840-1841`. Profile filter now admits `oilseed`, so the published 8-10% ceiling governs grade.
- **F-SUN-02 — No sunflower Ky drought overlay** — closed by `engine/yield.ts#WATER_STRESS_KY.sunflower:198`. Explicit `{overall: 0.85, flowering: 1.15}` band mapped by `waterStressCropIdFor:217`.
- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
