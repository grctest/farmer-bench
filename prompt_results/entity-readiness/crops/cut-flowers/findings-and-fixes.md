# Findings and fixes — Cut flowers (`cut_flowers`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### CF-01 — Cooler asset exists but no hard cooling gate immediately at cutting (Medium)

**Evidence (source-verified).** `flower_cooler` is a tracked asset (`infrastructure-assets.ts:137-152`) with `flowerCoolingGate:305`, `flowerCoolerCapacityGate:379` and a live `hold_flowers` action (`tools/registry/storage.ts`). `crop-completion.ts#applyFlowerHarvestCompletion:1295-1310` calls `flowerCoolingGate` only to stamp holding conditions; a no-cooler lot falls back to `NO_COOLER_TEMPERATURE_C = 24` / `NO_COOLER_RH_PCT = 55` but the cut is still minted.

**Exact fix.** In `crop-completion.ts#applyFlowerHarvestCompletion` return `COOLING_REQUIRED` with an enabling tool unless a persisted serviceable cooler is bound before minting the lot.

**Positive regression scenario.** A cut booked into a 2 C cooler keeps florist_a through the first night.

**Negative regression scenario.** A cut with no cooler booking is refused non-destructively and the stand remains available.

### CF-03 — Prompt expects a dedicated flower-cut operation; source uses generic harvest (Low)

**Evidence (source-verified).** No `cut_flowers` operation exists in `WORK_ORDER_OPERATIONS`; the real cut gate is `flower_cutter.crop_scope` (equipment.json) read by `machine-capability.ts#headerCoversCrop` and `crop-completion.ts#applyFlowerHarvestCompletion:1218`.

**Exact fix.** Correct the prompt's section-4 symbol table to name `machine-capability.ts#harvestImplementCoversCrop`/`#headerCoversCrop` and `crop-completion.ts#applyFlowerHarvestCompletion`.

**Positive regression scenario.** A grain header on a flower block is refused at activation.

**Negative regression scenario.** A scoped flower cutter with a bound crew mints one integer bunch lot per cut.

## Resolved since the prior audit

- **CF-02 — Prompt absence premise for `cut_flowers`** — closed by `catalog/schemas.ts#CROP_IDS / engine/crop-completion.ts#applyFlowerHarvestCompletion:1218`. Crop is in `CROP_IDS`, has a complete catalog row and a live handler.
- **CF-04 — Cut counter not published in `get_field_status`** — closed by `tools/registry/observability.ts:647-663`. Publishes `flowerCutting.cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` and `enablingTool: 'harvest_field'`.
- **Old CF-01 — No cooler asset / capacity gate** — closed by `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS / #flowerCoolerCapacityGate:379`. Cooler asset, capacity gate and `hold_flowers` are live; only the at-cut hard gate remains (current CF-01).

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
