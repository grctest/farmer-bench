# Gate 3 — Progressive and bounded

**Verdict: Partially functional.** Per-cut GDD, heat/lodging/water/N stress and nightly vase-life
decay all worsen under explicit clamps with integer bunch quantities and safe rounding. The
bounds are real, but two source-verified seams weaken them: persisted flowering heat never feeds
the grade (F5), and unheld lots decay at the cooler rate (F1), so the intended warm/dry penalty
is not applied to the dominant path.

## Progression and bound inventory

| Process | Progressive rule | Bound / clamp / rounding | Exact symbol | Evidence |
|---|---|---|---|---|
| Per-cut GDD | 720 °C·d at base 6.7 / upper 38; stand holds `flowering` from 360 °C·d; non-final cut resets GDD to 0, final clears stand | `stageForStandGdd` uses 0.5 fraction; `createFlowerCuttingState` requires positive integer cuts and ≥1 window | `catalog/.../sunflower_flowers.json`, `phenology.ts#stageForStandGdd:650-675`, `crop-completion.ts:1626-1643` | source-verified |
| Cut counter | `cutsThisYear + 1`; final cut when ≥3; reset via `flowerCutCycleForYear` only at year boundary | `expectedCutsPerYear` integer ≥1; `flowerHarvestReady` requires `cutsThisYear < expected` | `flower-contract.ts#flowerHarvestReady`, `phenology.ts#flowerCutCycleForYear:381-393`, `crop-completion.ts:1422-1428` | source-verified |
| Flowering heat | hot-day counter increments at night when `tMaxC > 32 °C`; 3 %/day mean loss (`FLOWERING_HEAT_RULES.sunflower_flowers` 2–4 %) | `FLOWERING_HEAT_RULES` kill 38 °C / 1 day; `pollinationFactor` clamped to ±0.15·sens | `timing-curves.ts#FLOWERING_HEAT_RULES:666-674`, `crop-kill-gates.ts:156-188`, `flower-quality.ts#flowerHarvestGrade:56-80` | source-verified — **but overlay omits `floweringHotDays` (F5)** |
| Sclerotinia pressure | `rotationPathogenPressure` reduces planting fitness by up to 0.08; floor 0.72 | `ROTATION_PATHOGEN_HOST_GROUPS.sunflower_flowers='sclerotinia'`, shared with `sunflower`/`dry_bean` | `crop-quality.ts#rotationPathogenPressure:1722-1740`, `:675`, `#ROTATION_PATHOGEN_HOST_GROUPS:1664-1669` | source-verified — **no harvest timing grade for flower (F6)** |
| Water/N stress | `WATER_STRESS_KY.sunflower_flowers.flowering = 1.25`; N sufficiency `nitrogenStressFactor` | Ky applied through `kyForCropStage`; factor clamped | `yield.ts:219-293`, `crop-nutrients.ts:255-261` | source-verified |
| Vase-life / grade decay | `advanceFlowerQuality`: remaining −days·decayPerDay, turgor −3·decay/day, damage +2·decay/day; downgrade at 35 %/65 % vase life or 45 %/25 % damage; cull at 0 life or 75 % damage | temperature penalty clamp 0–3, humidity 0–2, spoilage 1–2; vase-life rounded to 0.1 day; grade index monotonic | `flower-quality.ts#advanceFlowerQuality:153-209`, `NO_COOLER_TEMPERATURE_C=24`, `NO_COOLER_RH_PCT=55` | source-verified |
| Storage loss / quantity | `storageLossPct = max(previous, clamp((afterIndex−beforeIndex)*0.01, 0, 0.05))`; `keep=(1−loss)/(1−prevLoss)` | loss ≤1 %/grade step, ≤5 % per Night; `quantity = Math.round(qty·keep)`, `valueCents` rounded | `crop-quality.ts#advanceStoredCropQuality:1334-1362` | source-verified |
| Demand headroom | `settledBunches` accumulates; `headroom = max(0, cap − settled)` | cap 120–480; `soldBunches = min(requested, onHand)`; integer floors | `flower-enterprise.ts#floristDemandCapBunches:430-468`, `#settleFloristDemand:508-574` | source-verified |
| Grade haircut | A/B/C/cull = 0/0.08/0.22/0.65 | clamp valueFactor to 0.35..1 at harvest; `DEFAULT_GRADE_DISCOUNT` 0.05 for unknown | `grade-discounts.ts#GRADE_DISCOUNTS:63-66`, `crop-quality.ts:942` | source-verified |

## Bounded multi-night walk (source-derived, not executed)

A `florist_a` autumn sunflower lot stamped with 9 initial vase days and held with a live cooler
(3.5 °C / 92.5 %) has decayPerDay = 1.0: after 3 Nights vase life ≈ 6 (67 % of initial) → index
≥1 → `florist_b`; after 6 Nights ≈ 3 (33 %) → index ≥2 → `florist_c`; cull at 0 life or ≥75 %
damage. The same lot unheld but still carrying the harvest setpoints decays at the *same* 1.0/day
(F1), not the intended 24 °C/55 % rate of 4.75/day. Grade never resets upward and `cull` stays
`cull` (`advanceFlowerQuality` takes `Math.max(index, …)`), so there is no arbitrary reset.

## Gate tuple

- **Public tool/action + schema:** `end_day` / `reflect` (dispatcher-owned clock); `manage_storage action=hold_flowers`; `create_harvest_work_order`.
- **Registration/availability:** clock tools phase N/R preview only; storage/storage domain; work orders M/A/E.
- **Handler:** `advanceStoredCropQuality` / `advanceFlowerQuality`; `advanceCropStandTick` for GDD/heat.
- **Engine mutation:** quality snapshot, lot quantity/value, cut counter, stand GDD/stage.
- **Scheduler/Night caller:** Night agronomy tick and storage decay pass; `postFlowerCoolerOperatingCost` once/day.
- **Persisted state:** `storageQuality.flowerQuality`, `storageLossPct`, `lastFlowerDecayOrdinal`, `field.cropStand`.
- **Observation/alert:** `FLOWER_EXPIRY_DEADLINE` within 2 days of expiry, `FLOWER_EXPIRED` at cull (`advanceFlowerEnterpriseNight`).
- **Recovery action:** re-cool (`hold_flowers`) slows further decay but does not restore lost vase life; no free grade reset.
- **Buyer/disposal gate:** persisted grade read at sale; cull refused/disposed.
- **Ledger/NAV settlement:** decay lowers `lot.valueCents` (NAV) without a ledger entry; disposal posts once.
- **Exact symbol:** `flower-quality.ts#advanceFlowerQuality`, `crop-quality.ts#advanceStoredCropQuality`, `phenology.ts#flowerCutCycleForYear`, `flower-contract.ts#flowerHarvestReady`.
- **Evidence:** source-verified.

**Conclusion:** Progressive-and-bounded is satisfied mechanically; F1 and F5 are the two
material violations of the intended progression and are carried as findings.
