# Stage 3 — No-spray / no-fert tending (does withholding inputs actually change pest, quality and grade?)

**Verdict: Partially functional.** Evidence class: **source-verified**. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks. Runtime behavior **not re-probed**.

## Public tools and exact surface

| Tool / action | Phase | Domain | Registration | Notes | Evidence |
|---|---|---|---|---|---|
| `scout_field` (`action: 'scout'`) | `*` | `field_work` | `field-work.ts:699` (order 17.5) | read-only, no weed-tool cost | source-verified |
| `start_work_order` with `operation: 'weed'` | M/A/E | `scheduler` | `scheduler.ts:342` (order 10) | `weed` is in `WORK_ORDER_OPERATIONS` (`work-orders.ts:76`) | source-verified |
| `createSprayWorkOrder` / `createFertilizerWorkOrder` | M/A/E | work-order leaves | `registry-work-orders.ts` / `registry-work-orders.ts` | deliberately *not* called by the persona | source-verified |
| `spray_field`, `fertilise_field` | M/A/E | `field_work` | `field-work.ts:370`, `:589` | deliberately skipped | source-verified |

Schema admission/alias normalization for `scout_field` is via `TOOL_ARG_KEYS_BY_NAME`/`normalizeToolArgKeys`/`validateToolArgs`; dispatcher normalization at `dispatcher.ts:1361`. One registration per name (source-verified).

## Evidence matrix

| Mechanic | Authority and live caller | Does withholding inputs change it? | Result |
|---|---|---|---|
| `fieldPestQuality` | `agronomy.ts#fieldPestQuality:1021-1108`, live caller `createAgronomySystem` at `:1694` | Yes: untended pressure grows from 0.1/0.08/0.05 (`pestPressureComponents:889-971`) so `1 − max(pressure)` falls toward the ~0.55 floor; `recentlyWeeded` resets like chemistry (`:1071-1088`) | **Pass** — source-verified |
| `dailyQualityProduct` | `phenology.ts#dailyQualityProduct:831`, folded into `cumulativeQuality` via `seasonQualityIndex` at `:816` | Yes: pest, nutrient, water, thermal, physical and management channels are each a factor; one degraded channel drags the geometric product | **Pass** — source-verified |
| `floweringHeatGroup` / `FLOWERING_HEAT_RULES` | `crop-zones.ts#floweringHeatGroup:1744-1780` (flower branch `:1776`), `timing-curves.ts#FLOWERING_HEAT_RULES:657-674` | **No, for grade:** the only live flower-grade call site omits `floweringHotDays` — see MI-12 | **Fail (MI-12)** |
| Hand weeding reachable | `start_work_order operation:'weed'`, `weededRecently` consumed by `fieldPestQuality` | Yes — mechanical control resets weed pressure without chemistry | **Pass** — source-verified |
| Alerts stay actionable | `scout_field` returns `weedLadderCostOrdering`, resistance advice (`crops.md:15`); spray gate names `scout_field` when applicable | Yes, and flowers have no pest profile so `SCOUT_REQUIRED` is inapplicable (`crop-quality.ts` host group only) | **Pass** — source-verified |

## Complete trace

- **Withheld spray → quality:** `createAgronomySystem` computes `pestQ = fieldPestQuality(...)` (`agronomy.ts:1691-1755`) and passes the categories into `phenology.ts#advanceStand...` → `dailyQualityProduct` → `cumulativeQuality`. Flowers have no entry in `PEST_PROFILES` (`pests.ts:339`), so `profileForCropState` returns undefined and `fieldPestQuality` uses the profile-less pressure path (`pestPressureComponents:971` returns growth pressure); `pestQuality = 1 − max(pressure)` (`pests.ts:278-285`). Hand weeding via a `weed` work order trips `recentlyWeeded` and resets pressure. **The no-input choice is not cosmetic** — it changes the quality integral that drives grade and yield (source-verified).
- **Withheld fertilizer → quality:** nutrient sufficiency enters `dailyQualityProduct` through the nutrient channel; harvest nutrient export is capped by the available soil pool (`crop-operations.md:25`). Not modeled as a flower-specific lever, but live through the shared quality product (source-verified).
- **Flower grade inputs:** `crop-quality.ts#harvestQualityOverlay:920-932` calls `evaluateFlowerQuality` with `cumulativeQuality`, `infectionPressurePct` (stand infection), hail/frost damage, water stress and delayed days. `evaluateFlowerQuality` → `flowerHarvestGrade` (`flower-quality.ts:56-80`) assigns `florist_a/b/c/cull` at 88/72/50 and applies GRADE_DISCOUNTS 0/0.08/0.22/0.65 (`grade-discounts.ts:63-66`).
- **The open defect (MI-12):** `flowerHarvestGrade` computes a heat penalty from `input.floweringHotDays` and `FLOWERING_HEAT_RULES[input.cropId]`, but `harvestQualityOverlay` never passes `floweringHotDays`; grep of all `evaluateFlowerQuality` callers shows only `crop-quality.ts:921` in production. Stand `floweringHotDays` is persisted (`phenology.ts:267`, `agronomy.ts:1860-1973`) and exposed in `get_field_status` (`observability.ts:712`), but no settlement path consumes it for flower grade. This is the still-open residue of AUD-02 at its current symbol owner.
- **Scheduler/Night caller:** `agronomy.ts#createAgronomySystem` every tick; `crop-quality.ts#advanceStoredCropQuality` at Night for decay; `flower-enterprise.ts#advanceFlowerEnterpriseNight` for expiry notices (no settlement).
- **Ledger/NAV:** withholding inputs saves cash at order time (real spend) and lowers `cumulativeQuality` → lower `valueFactor` at harvest → lower lot book value and grade-adjusted settled price. No separate "no-input" ledger line; economics flow through normal postings.

**Finding:** MI-12 (High) — see `findings-and-fixes.md`.
