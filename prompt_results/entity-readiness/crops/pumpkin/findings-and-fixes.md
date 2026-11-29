# Findings and fixes — Pumpkins (`pumpkin`)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless otherwise labelled.

Current finding count: **4** (resolved findings are listed separately and are not counted).

## Ranked findings (current)

### F-PUMP-02 — High: CONTRACT_GATED_CROPS is a price fallback, not a hard sale prerequisite

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `timing-curves.ts#CONTRACT_GATED_CROPS` aliases `CONTRACT_DISCOUNTED_CROPS` (`:991-1016`); the source comment explicitly says 'no hard no-sale gate' (`:984-989`) and `contractSettlementMode:1027-1033` returns `'spot_fallback'`. Pumpkin is a member and is consumed at harvest (`crop-completion-harvest.ts:656-662`). The prompt asserts a signed buyer is a prerequisite.

**Fix**: If a hard prerequisite is intended, add a fail-closed sale gate keyed on signed-buyer state in `market-sale-paths.ts#settledLotPriceCents`; otherwise document priced-fallback semantics.

**Positive regression scenario**: A contracted pumpkin lot earns the full band.

**Negative regression scenario**: An uncontracted lot takes the 0.8x fallback and cannot earn the premium.

### F-PUMP-01 — Medium: Soil-temperature gate is 12 C, not the prompt/design 10 C

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `timing-curves.ts#PLANTING_SLOPES.pumpkin.minSoilTempC=12` (`:118-125`) while `crops/pumpkin.json#gdd.base_c=10`; `tools/work-order-planning.ts:222-225` explicitly registers 12 C as the calibrated warm-cucbit gate and states the 10 C prompt figure is not the published gate. Pumpkin has no calibrated group (`timing-curves.ts:390-401`).

**Fix**: If the 10 C design figure is intended, set `PLANTING_SLOPES.pumpkin.minSoilTempC` to 10; otherwise keep 12 C and correct the prompt/design doc.

**Positive regression scenario**: A 10.5 C seedbed passes for pumpkins.

**Negative regression scenario**: A 7 C seedbed is refused.

### F-PUMP-03 — Low: Pollination effect is catalog 'strong', not fs25_boosted as the prompt states

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: `crops/pumpkin.json#pollination_effect='strong'` (`:71`); `bees.ts#POLLINATION_EFFECT_SENSITIVITY.strong=1` (`:500`) and `CROP_POLLINATION.pumpkin=[1,1]` (`:515`), with a live caller at `crop-completion-harvest.ts:1004`. Historical premise drift.

**Fix**: Update the prompt/design to cite 'strong'; no code fix needed.

**Positive regression scenario**: A 1 hive/ac placement maximises fruit set.

**Negative regression scenario**: Removing hives cuts realised yield.

### F-PUMP-04 — Low: No runtime proof of hand-harvest labour binding or 7-14 day chilling curve

**Status**: Current. **Evidence class**: source-verified.

**Evidence**: Crew-bound hand harvest is live: `tools/registry-work-order-harvest.ts:485-550` requires a qualified crew via `handHarvestLabourRequirementForCrop` (`engine/scheduler/capacity.ts:90`), returning `HAND_HARVEST_CREW_REQUIRED`; produce grades immature/chilled/rotted exist in `grade-discounts.ts` and holding handling in `grain-handling.json`. No dispatcher probe confirmed the 10 C chilling injury or holding-life regrade.

**Fix**: Run an authorised fixed-seed playthrough and assert the stated unit/binding/regrade outcome.

**Positive regression scenario**: A chilled lot grades 'chilled' and earns less.

**Negative regression scenario**: A held-past-14-day lot grades 'rotted'.

## Now-fixed / resolved (no longer reproduce)

None from the prior audit remain unresolved; see the items below.

## Now-fixed items (verified against current source)

- Earlier caller-controlled sale pricing is fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (market-channels.ts:933, markets-tool-sell-spot.ts:522, markets-specialty.ts:1299, markets.ts:612, logistics.ts:1627).
- Proposed-order seed charging with no bound machine/operator is fixed: work orders bind or queue via `registry-work-order-activation.ts` and `isBoundWorkOrder` gates seed consumption.
- The fruit/produce profile is modelled explicitly (80-85% ideal holding moisture, 10-13 C / 70-75% RH, no test weight) in `grain-handling.json`.
- The strongest pollination response is implemented under catalog flag `strong` with a live caller (`bees.ts:500,515`, `crop-completion-harvest.ts:1004`).
- `fresh_pumpkin` specialty programme and produce grades immature/chilled/rotted are live (`specialty-contracts.ts:825`, `grade-discounts.ts`).
- Hand harvest is a real crew-bound work order (`tools/registry-work-order-harvest.ts:485-550`), not a free action.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
