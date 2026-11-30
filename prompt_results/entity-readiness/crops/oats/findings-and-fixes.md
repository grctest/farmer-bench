# Findings and fixes — Oats (`oats`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### F-OAT-01 — Straw byproduct still recognises `other_income` in the bale path (High)

**Evidence (source-verified).** The harvest path no longer books straw income — `crop-completion-harvest.ts:310-320` creates a `straw-bedding` inventory lot only. The `bale_straw` operation still posts an `inventory` debit / `other_income` credit at `crop-operations.ts#applyFieldOperationCompletion:1787-1803` with no signed buyer.

**Exact fix.** Defer the `other_income` posting to a straw sale in `crop-operations.ts:1787-1803`; keep an inventory-only entry at creation and add a double-count guard in `settledLotPriceCents`.

**Positive regression scenario.** Harvesting or baling an oat field leaves zero `other_income` until a straw sale settles.

**Negative regression scenario.** Calling bale twice on the same order produces no second income credit.

### F-OAT-03 — US No.1 grade unreachable for the 32 lb/bu oat band (Medium)

**Evidence (source-verified).** `harvest.ts#harvestGrade:188` hardcodes US No.1 at `testWeight >= 58`; `crop-quality.ts#grainTestWeightBand` derives 30-32 lb/bu for oats from the grain-handling profile.

**Exact fix.** Give the low-test-weight band its own top-grade ladder or normalise the realised test weight in `crop-quality.ts#grainTestWeightBand` / `harvest.ts#harvestGrade`.

**Positive regression scenario.** A high-quality oat lot at 32 lb/bu reaches its top published grade.

**Negative regression scenario.** A genuinely light oat lot below the crop floor is still docked.

## Resolved since the prior audit

- **F-OAT-02 — Calibrated spring-grain soil gate was 3 C** — closed by `engine/timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.spring_grain:347-353`. Now `minSoilTempC: 4`, matching `PLANTING_SLOPES.oats:63` and `oats.json#gdd.base_c = 4.4` within the published floor.
- **F-OAT-04 / advisory legacy stress helper — Legacy helper assumed authoritative** — closed by `engine/agronomy.ts#waterStressKyDiagnostics:166`. Live in observation/view/tool paths; `etDeficitYieldFactor` is the live settlement path.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
