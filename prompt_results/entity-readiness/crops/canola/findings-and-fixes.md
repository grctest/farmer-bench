# Findings and fixes — Canola (`canola`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-CAN-04 — Pollination and pounds/bushel settlement not runtime-probed (Low)

**Evidence (source-verified).** `bees.ts#POLLINATION_EFFECT_SENSITIVITY.fs25_boosted:500` with live `canonicalPollinationFactor` in `crop-completion-harvest.ts`; no fixed-seed probe measured paid-hive ROI or 1,050c/bu realisation. **source-verified** that the mechanic is wired; **not runtime-probed** for ROI.

**Exact fix.** Run an authorised fixed-seed playthrough and assert the paid-hive ROI outcome.

**Positive regression scenario.** A paid hive raises realised yield and cash beyond its cost.

**Negative regression scenario.** No hive leaves measurable money on the table.

## Resolved since the prior audit

- **F-CAN-01 — Legacy optimal planting day preceded the catalog optimum** — closed by `engine/timing-curves.ts#PLANTING_SLOPES.canola:84-90`. Now `optimalDay: 98` (Apr 1-15 midpoint) with a corrected comment; the prior March-8 finding no longer reproduces.
- **F-CAN-02 — No canola Ky drought overlay** — closed by `engine/yield.ts#WATER_STRESS_KY.canola:197`. Explicit `{overall: 0.95, flowering: 1.2}` band mapped by `waterStressCropIdFor:217`.
- **F-CAN-03 — Oilseed harvest moisture used the grain default** — closed by `engine/crop-quality.ts#grainMoistureBandsForCrop:1812-1813,1840-1841`. Profile filter now admits `handling_class === 'oilseed'` so the published 8-10% ceiling governs grade.
- **Advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
