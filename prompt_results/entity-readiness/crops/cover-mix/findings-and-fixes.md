# Findings and fixes — Cover crop mix (`cover_mix`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### CM-01 — Grazing seam is domain-gated behind livestock for a no-herd persona (Medium)

**Evidence (source-verified).** `tools/registry/intercropping.ts#graze_cover_crop:49-54` sets `available: (state) => state.livestock.length > 0` and `prerequisite: 'livestock'`, while `terminate_intercrop` remains available; the recorded persona runs no livestock.

**Exact fix.** Add a custom-grazing contractor capacity input to `tools/registry/intercropping.ts#graze_cover_crop`, or document termination as the only no-herd seam.

**Positive regression scenario.** A no-livestock farm books a hired grazer and still receives manure/biomass effects.

**Negative regression scenario.** A no-livestock `graze_cover_crop` call fails its prerequisite and mutates no state.

### CM-03 — Service-credit watermark is field-year, not a general once-per-crop guard (Medium)

**Evidence (source-verified).** `crop-operations.ts#applyCoverTermination:1146` guards the 5,000c/ac credit only by `field.serviceCreditPostedYearIndex !== completedClock.yearIndex`; the history write at :1120 uses `withFieldHistory`, not `withFieldHistoryOncePerCropYear`.

**Exact fix.** Route cover-mix termination through `field-history.ts#withFieldHistoryOncePerCropYear` and key the watermark to the same `(cropId, yearIndex, fieldId)` pair in `crop-operations.ts#applyCoverTermination`.

**Positive regression scenario.** Two termination completions in one field-year leave one history row and one 5,000c/ac posting.

**Negative regression scenario.** A genuine new-season cover_mix still posts exactly one credit.

### CM-02 — Soil-temperature gate is 4 C while the GDD base is 0 C (Low)

**Evidence (source-verified).** `catalog/data/crops/cover_mix.json#gdd.base_c = 0` while `timing-curves.ts#PLANTING_SLOPES.cover_mix.minSoilTempC = 4`.

**Exact fix.** Correct the prompt to state a 0 C GDD base and 4 C seedbed gate, or align the slope gate to 0.

**Positive regression scenario.** A 3 C seedbed is refused while GDD still accrues above 0 C.

**Negative regression scenario.** Changing the gate does not alter the null-price/no-yield economics.

### CM-04 — Unsellable cover_mix is still listed on two market channels (Low)

**Evidence (source-verified).** `catalog/data/markets/markets.json:23,77` lists `cover_mix` in `spot_elevator` and `direct_csa` though price/yield are null and `harvest.ts#harvestToInventory` throws `UNSELLABLE_CROP`; no cash can mint but the surface invites a doomed sale.

**Exact fix.** Remove `cover_mix` from sellable channel `crop_ids`, or add an explicit `UNSELLABLE_CROP` refusal keyed on null base price.

**Positive regression scenario.** No channel advertises a sale for cover_mix; termination is the only closing action.

**Negative regression scenario.** A forged cover_crop lot sale is refused with a specific non-destructive code.

## Resolved since the prior audit

- **Service-credit cash/NAV producers — Credit had no ledger/NAV consumer** — closed by `engine/crop-operations.ts:1146-1178 / engine/scoring.ts`. One posting per field-year, consumed by scoring and NAV.

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
