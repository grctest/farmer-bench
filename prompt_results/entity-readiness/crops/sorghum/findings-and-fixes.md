# Findings and fixes — Sorghum (`sorghum`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-SOR-02 — US No.1 grade unreachable at the 56 lb/bu sorghum band (Medium)

**Evidence (source-verified).** `harvest.ts#harvestGrade:188` hardcodes US No.1 at `testWeight >= 58` while the sorghum grain profile is 56 lb/bu and `crop-quality.ts#grainTestWeightBand` returns that band.

**Exact fix.** Give the low-test-weight band its own top-grade ladder or normalise the realised test weight.

**Positive regression scenario.** A high-quality sorghum lot at 56 lb/bu reaches its top published grade.

**Negative regression scenario.** A light lot below the crop floor is still docked.

### F-SOR-03 — Jul 5 planting to maturity before frost not runtime-probed (Low)

**Evidence (source-verified).** `timing-curves.ts#FINAL_PLANTING_DAYS.sorghum:931` (170), 1,300 GDD and an Oct 31 harvest close are source-verified; no fixed-seed dispatcher probe was run.

**Exact fix.** Run an authorised fixed-seed playthrough and assert the maturity/binding outcome.

**Positive regression scenario.** A Jul 5 planting reaches mature within the horizon.

**Negative regression scenario.** A post-day-170 planting voids coverage and misses maturity.

## Resolved since the prior audit

- **F-SOR-01 — Prompt premise 'no WATER_STRESS_KY entry' was stale** — closed by `engine/yield.ts#WATER_STRESS_KY.sorghum:202`. Explicit `{overall: 0.65}` band with `waterStressCropIdFor:217` mapping replaces the fallback.
- **F-SOR-04 / advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
