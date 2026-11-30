# Findings and fixes — Ornamental sunflower (`sunflower_flowers`) (renewed analysis, 2026-11-30 current-source trace)

Evidence classes: **source-verified** = direct read of a current `src/` symbol; **source-derived** = arithmetic/control-flow consequence of source, not executed; **committed-artifact** = dated repository file, not runtime proof; **historical** = prior-audit pointer only; **runtime-probed** = fixed-seed dispatcher probe (none were run). No runtime success is claimed.

## Remaining findings (current source)

### OS-01 — Cooler exists but no hard cooling gate at stem cut (Medium)

**Evidence (source-verified).** `applyFlowerHarvestCompletion:1295-1310` calls `flowerCoolingGate` only for holding conditions; an unheld stem lot decays from `NO_COOLER_TEMPERATURE_C = 24` / `NO_COOLER_RH_PCT = 55` but the cut is still minted. The cooler asset/capacity gate and `hold_flowers` live in `infrastructure-assets.ts` / `tools/registry/storage.ts`.

**Exact fix.** Return `COOLING_REQUIRED` with an enabling tool in `crop-completion.ts#applyFlowerHarvestCompletion` unless a persisted serviceable cooler is bound.

**Positive regression scenario.** A stem cut booked into a 2 C cooler keeps florist_a through the first night.

**Negative regression scenario.** A cut with no cooler booking is refused non-destructively and the stand remains available.

### OS-03 — Per-bunch dried-flower aliases exceed the stated no-processing scope (Low)

**Evidence (source-verified).** `value-added-processing.ts:160-186` accepts both flower ids as dried-flower line inputs and converts bunches via `flowerBunchesToPounds`; no oilseed bushel alias is involved.

**Exact fix.** Clarify the prompt scope to permit the flower-only dried-bunch line, or gate those aliases behind an explicit enterprise.

**Positive regression scenario.** A flower bunch entering a dried-flower line converts through catalog net weight, never bushels.

**Negative regression scenario.** No oilseed test weight, crush price or self-heating bin path is reachable from a `sunflower_flowers` lot.

## Resolved since the prior audit

- **OS-02 — Prompt absence premise for `sunflower_flowers`** — closed by `catalog/schemas.ts#CROP_IDS / catalog/data/crops/sunflower_flowers.json`. Distinct crop id with a complete catalog row; shared Sclerotinia group and boosted pollination are live.
- **OS-04 — Cut counter not published in `get_field_status`** — closed by `tools/registry/observability.ts:647-663`. Publishes `flowerCutting.cutsThisYear`, `expectedCutsPerYear`, `gddToNextCut` and enabling tool.
- **Old OS-01 — No cooler asset / capacity gate** — closed by `engine/infrastructure-assets.ts#flowerCoolerCapacityGate:379`. Cooler/capacity/`hold_flowers` are live; only the at-cut gate remains (current OS-01).

## Re-verified as functional (no open finding)

- Caller-controlled sale pricing stays fixed: every outlet calls `market-sale-paths.ts#settledLotPriceCents` (sell-spot:563, market-channels:944, markets-specialty:1300, logistics:1629, markets:632, engine/markets:767). **source-verified**.
- Proposed work orders bind or queue before seed consumption (`registry-work-order-activation.ts`, `isBoundWorkOrder`). **source-verified**.
- `timing-curves.ts#MULCH_BONUS_CROPS` (1087-1095) is consumed at harvest (`crop-completion.ts`). **source-verified**.
- `tick.ts#runTick` → `state/invariants.ts#assertStateInvariants` and `scoreFarmRun` persist lots/receivables/NAV across ticks and the year boundary. **source-verified**.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
