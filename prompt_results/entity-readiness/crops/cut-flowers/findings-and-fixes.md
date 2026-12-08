# Findings and fixes — `cut_flowers`

Severity-ranked. Every finding has an exact location, claim-vs-source, why it matters, an exact fix, and positive/negative regression scenarios. Evidence classes: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none).

---

## CF-ECON-01 — Florist demand cap is orders of magnitude below per-acre output (High, economic)

- **Location:** `src/farmbench/engine/flower-enterprise.ts:28-29` (`FLORIST_DEMAND_MIN_BUNCHES=120`, `FLORIST_DEMAND_MAX_BUNCHES=480`), `:219-234` (`floristDemandCapBunches`); `src/farmbench/catalog/data/crops/cut_flowers.json` (`yield_ceiling` 12,000 bunch/ac); `src/farmbench/engine/infrastructure-assets.ts:346` (cooler 2,400 bunches).
- **Claim vs source:** the prompt/design treats the florist channel as the primary premium outlet. Source-verified arithmetic: the annual florist cap is ≤480 bunches while one acre can yield up to 12,000 and the cooler holds 2,400. Premium revenue (≤480 × ~$6.50 ≈ $3,120) cannot cover cooler capital ($4,000) + operating (~$4,000/yr) + four cuts of labour ($1,920/ac).
- **Re-verified (enhancement pass):** constants unchanged at `flower-enterprise.ts:28-29` and `:219-234`; cooler 2,400 bunches at `infrastructure-assets.ts:350`; yield ceiling 12,000 bunch/ac at `cut_flowers.json:41`. **Correction (number):** cooler operating is not ~$4,000/yr. `postFlowerCoolerOperatingCost` posts every day at the published setpoints: `900×1.65 + 200×1.125 = 1,710¢/day` (`infrastructure-assets.ts:361-362,622-652,661-690`), i.e. ~$6,242/yr, which strengthens the finding. **Precision (labour):** the $480/ac/cut catalog rate (`scheduler/capacity.ts:180-186`) is divided by `flowerCutHoursValueFactor(12h) = 24/(24+12) ≈ 0.667` when no worker posting exists (`labor.ts:200-208`; `crop-completion.ts:1527-1604`), so the fallback charge is ~$720/ac/cut (≈$2,880 for four cuts); an employed cutter's wage posting replaces it. Severity stays High.
- **Why it matters:** a benchmark farmer optimising this crop cannot be profitable; most output is forced to the −60% cull outlet or paid disposal. It is an economic-viability defect, not a crash.
- **Exact fix:** recalibrate `FLORIST_DEMAND_MIN/MAX_BUNCHES` in `flower-enterprise.ts` to block-scale (e.g. tied to acres × expected bunches/ac), or add a per-acre demand term in `floristDemandCapBunches`. Re-derive cooler capacity and cut labour against the new cap.
- **Positive regression:** a 1-acre, four-cut season sells most bunches at florist grade and shows a positive or clearly-bounded margin in `get_flower_enterprise_budget`.
- **Negative regression:** a large block still caps florist settlement at the seed-derived headroom and the remainder is culled/disposed without minting cash.

---

## CF-COOL-01 — Cut-time cooling gate is neither a capacity gate nor a physical cooler link (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1445-1486` (only `flowerCoolingGate(state)`, then `holdingTempC/Rh` merged; no `storageStructureId`); `src/farmbench/engine/crop-quality.ts:1253-1290` (decay keyed on `lot.storageStructureId`); `src/farmbench/engine/infrastructure-assets.ts:532-556` (`flowerLotHoldingFailed`).
- **Claim vs source:** the prompt asks for "a hard cooling gate right after cutting". Source has a serviceability gate but (a) not capacity, (b) does not place the lot in the cooler. The lot inherits cooler temperature for decay even while un-held, and a cooler failure after harvest is invisible because `storageStructureId` is unstamped.
- **Re-verified:** `crop-completion.ts:1445-1478` (only `flowerCoolingGate(state)`), `:1479-1550` (only `holdingTempC/RhPct` merged into `storageQuality`, no `storageStructureId`); `crop-quality.ts:1253-1290` (decay keys on `lot.storageStructureId`); `infrastructure-assets.ts:532-554` (`flowerLotHoldingFailed` returns false for an unstamped lot). Capacity gate `flowerCoolerCapacityGate` is reached only from `hold_flowers` (`storage.ts:1328`) and alerts (`observe-alerts.ts:2305`), never from the cut. (source-verified)
- **Why it matters:** a full or later-failing cooler does not actually damage the lot as the cold-chain design intends, and capacity is bypassed.
- **Exact fix:** in `applyFlowerHarvestCompletion`, call `flowerCoolerCapacityGate(state, bunches)` and stamp `storageStructureId: cooling.structureId` (and capacity accounting) on the minted lot, or require `manage_storage action=hold_flowers` before settlement.
- **Positive regression:** harvesting when the cooler is full queues the order (or reduces the lot) rather than minting a "cooled" lot; a cooler that fails afterwards downgrades the held lot at the next Night.
- **Negative regression:** a serviceable, under-capacity cooler still accepts the cut and the lot decays normally.

---

## CF-RAIN-01 — Rain/open-bloom damage never reaches the flower grade (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1440-1443` (`rainDamagePct: 0`, `daysBeforeMaturity: 0`); `src/farmbench/engine/crop-quality.ts:875-884` (flower branch ignores `input.rainDamagePct`); compare grain use at `crop-quality.ts:985-987`.
- **Claim vs source:** the prompt requires rain on open blooms to damage the cut. Source hardcodes zero rain damage for the flower overlay.
- **Re-verified:** `crop-completion.ts:1441-1442` still passes `rainDamagePct: 0, daysBeforeMaturity: 0`; `crop-quality.ts:872-884` never reads `input.rainDamagePct` in the flower branch (the grain branch does). (source-verified)
- **Why it matters:** wet-weather bloom damage is a defining risk for cut flowers and is currently invisible to grade/price.
- **Exact fix:** compute a rain/wetness damage term from persisted weather + stage in `applyFlowerHarvestCompletion` and pass it (plus a flower-specific `daysBeforeMaturity` penalty) into `FlowerQualityInput`; consume it in `flowerHarvestGrade` (`flower-quality.ts:55-79`).
- **Positive regression:** cutting during/after heavy bloom-stage rain yields a lower grade than a dry cut on the same stand.
- **Negative regression:** a dry cut keeps the same grade as today (no spurious penalty).

---

## CF-INSURE-01 — No final-planting date / prevented-planting path for cut_flowers (Medium)

- **Location:** `src/farmbench/engine/timing-curves.ts:956-994` (`NON_RMA_FINAL_PLANTING_DAYS` has no flower entry; no RMA profile); `:1018-1033` (`finalPlantingCoverage` → `no_deadline_priced`).
- **Claim vs source:** the prompt asks prevented-planting insurance to use the same calendar. Source has no calendar for flowers.
- **Re-verified:** `timing-curves.ts:956-971` (`NON_RMA_FINAL_PLANTING_DAYS` has no `cut_flowers`) and `calibrated-finance.ts:134-210` (`RMA_CROP_PROFILES` has no flower entry); `timing-curves.ts:1019-1028` returns `no_deadline_priced`. (source-verified)
- **Why it matters:** late planting voids nothing and earns no coverage; the insurance/replant path is inert for this crop.
- **Exact fix:** add `cut_flowers` (and `sunflower_flowers`) to `NON_RMA_FINAL_PLANTING_DAYS` or an `RMA_CROP_PROFILES` entry; route `plant_crop`/replant through `finalPlantingCoverage`.
- **Positive regression:** planting after the published final day voids coverage; before it stays covered.
- **Negative regression:** an in-window planting is unaffected.

---

## CF-OBS-01 — Stem length / bloom quality not published before booking (Medium)

- **Location:** `src/farmbench/tools/registry/observability.ts:460` field-status blocks (no stem length/bloom count/projected grade); values exist in `flower-quality.ts:85-130`.
- **Claim vs source:** the prompt requires stem-length/bunch-quality gates published in `get_field_status`. They are consumed at settlement but not surfaced.
- **Re-verified:** no `stemLength`, `bloomCount` or `evaluateFlowerQuality` reference exists anywhere in `observability.ts`; field status publishes only `flowerCutting {cutsThisYear, expectedCutsPerYear, gddToNextCut, enablingTool}` at `:685-701`. (source-verified)
- **Why it matters:** the agent cannot compare cut quality prospectively.
- **Exact fix:** add a projected flower-quality block (stem length, bloom count, grade) to `get_field_status` by calling `evaluateFlowerQuality` with the stand's current state.
- **Positive regression:** the agent sees a projected grade and can choose to wait or cut.
- **Negative regression:** fields without a flower stand are unchanged.

---

## CF-SCL-01 (Medium) — Shared Sclerotinia pressure is not published for cut_flowers

- **Location (corrected):** `src/farmbench/tools/registry/observability.ts:658-667` (`sclerotiniaPressure` only when `cropId === 'dry_bean'`); host group includes cut_flowers at `src/farmbench/engine/crop-quality.ts:1629`.
- **Claim vs source:** shared Sclerotinia host pressure should be observable. It is computed for the rotation group but not exposed for the flower id.
- **Correction (enhancement pass):** the original location `observability.ts:664-672` was stale; the condition is at `:658-667`. The host map is a single entry per crop at `crop-quality.ts:1629` (the original `:1624-1629` range covers it). Mechanism unchanged. (source-verified)
- **Why it matters:** the agent cannot see disease pressure before a spray decision.
- **Exact fix:** broaden the `sclerotiniaPressure` condition in `observability.ts` to any id in the Sclerotinia host group (use a helper from `crop-quality.ts`).
- **Positive regression:** cut_flowers after sunflower/dry_bean shows non-zero pressure.
- **Negative regression:** a non-host crop still shows `null`.

---

## CF-OP-01 — `cut_flowers` work-order operation and `flower_cutter` specialty are dead vocabulary (Low)

- **Location:** `src/farmbench/engine/scheduler/work-orders.ts:93` (`'cut_flowers'`), `src/farmbench/engine/scheduler/index.ts:258` (`cut_flowers: 'flower_cutter'`), `src/farmbench/catalog/equipment.ts:29`; no tool creates a `cut_flowers` operation (grep).
- **Claim vs source:** the design implies a crop-scoped cut operation. The live path is `harvest` (operation `harvest`, specialty `machine_operator`); the crop-scoped *machine* check still applies (`machine-capability.ts:864-902`).
- **Re-verified:** `scheduler/work-orders.ts:93`, `scheduler/index.ts:258`, `catalog/equipment.ts:29`, and no match for `cut_flowers` anywhere under `src/farmbench/tools/` (only `scheduler/capacity.ts:180-181` maps hours). (source-verified)
- **Why it matters:** misleading surface; a future maintainer may assume the specialty is enforced.
- **Exact fix:** either route flower harvest through the `cut_flowers` operation in completion, or remove the unused operation/specialty entries.
- **Positive regression:** a cut binds the flower_cutter specialty (if wired).
- **Negative regression:** non-flower harvests are unchanged.

---

## CF-GUIDE-01 — `get_crop_guide` omits the cut plan (Low)

- **Location:** `src/farmbench/tools/registry/observability.ts:1633-1860`.
- **Claim vs source:** the prompt asks the guide to expose window, stages, forecast, cuts. The guide exposes `gdd`, `harvestMonths`, `yieldCeiling`, price unit, but not `cutting.windows`, `expected_cuts_per_year`, `maturity_stage`.
- **Re-verified:** `observability.ts:1780-1845` (`cropGuide`) has no `cutting` key. It does publish `finalPlantingDay` for every crop at `:1787` (the `:1673-1675` window-only sorghum branch is not the only place a deadline is surfaced). (source-verified)
- **Why it matters:** the agent must inspect a live field to learn the cut plan.
- **Exact fix:** add `cutting: catalogCrop.cutting` to the `cropGuide` object in `observability.ts`.
- **Positive regression:** `get_crop_guide cut_flowers` returns four windows and the flowering maturity stage.
- **Negative regression:** crops without a cutting plan return `null`.

---

## CF-NAME-01 — Catalog display name drifts from the prompt (Low)

- **Location:** `src/farmbench/catalog/data/crops/cut_flowers.json:3` (`"Annual cut flowers (mixed bedding)"`).
- **Claim vs source:** prompt says "Cut flowers — repeat-cut bouquet flowers".
- **Re-verified:** `cut_flowers.json:3` still reads `"Annual cut flowers (mixed bedding)"`. (source-verified)
- **Why it matters:** documentation/identity drift only; no behaviour change.
- **Exact fix:** update the catalog `name` (or the prompt) to one canonical label.
- **Positive regression:** guide and prompt agree.
- **Negative regression:** id and units unchanged.

---

## Prior items checked (from prompt notes)
- **CF-02 absence premise** — resolved: crop exists (`schemas.ts:59`, catalog row, `applyFlowerHarvestCompletion`). Not re-reported.
- **CF-04 cut counter** — resolved in current source (`observability.ts:685-699`). The prompt's "remaining caveat" is stale.
- **CF-01 cooling gate** — still open; re-scoped above as CF-COOL-01.
- **CF-03 doc drift** — recorded as CF-GUIDE-01/CF-NAME-01.

---

## New findings (enhancement pass)

## NEW-01 (Medium) — Flowering heat loss never reaches the flower grade

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-quality.ts:872-884` (the only `evaluateFlowerQuality` caller); `src/farmbench/engine/flower-quality.ts:32-41` (`FlowerQualityInput.floweringHotDays`), `:55-66` (`flowerHarvestGrade` heat rule); `src/farmbench/engine/phenology.ts:200` and `src/farmbench/engine/agronomy.ts:1966` (stand persists `floweringHotDays`); `src/farmbench/engine/observe-alerts.ts:1233-1241` (alert says heat/shatter loss applies).
- **Claim vs source:** `FLOWERING_HEAT_RULES` for both flower ids (`timing-curves.ts:682-694`) can reduce `flowerHarvestGrade`, but the harvest overlay never passes `floweringHotDays` (it is not even an accepted key of `harvestQualityOverlay`'s input type at `crop-quality.ts:809-842`), so `heatLossPct` is always 0 at grading. The agent is alerted that heat loss applies while the grade ignores it.
- **Why it matters:** a hot bloom has no quality cost for either ornamental crop; the heat rule is dead at the only grading seam.
- **Exact fix:** add `floweringHotDays?: number` to the `harvestQualityOverlay` input type and forward `stand.floweringHotDays` into `evaluateFlowerQuality` in the flower branch (`crop-quality.ts:873-884`). No extra caller work in `crop-completion.ts` beyond what it already passes.
- **Positive regression scenario:** a stand with 3 hot flowering days grades below the identical stand with 0.
- **Negative regression scenario:** non-flower crops and flower stands with no hot days keep today's grade.

## NEW-02 (Medium) — `predictedFloweringDay` is never re-based after a cut, so cuts 2–4 show a stale date

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/phenology.ts:23-50` (`predictedFloweringDayFor`), `:671-674` (Night recompute uses `stand.plantingDay` and `stand.gddTarget`); `src/farmbench/engine/crop-completion.ts:1577-1589` (regrow resets `gddAccrued` but not `plantingDay`); `src/farmbench/tools/registry/observability.ts:674-683` (published to the agent).
- **Claim vs source:** after a non-final cut the stand resets `gddAccrued=0` and increments the cut ledger, but `predictedFloweringDay` is recomputed from the original planting day and the full target every tick, so it always equals the first-cut date. For cuts 2–4 the field status shows a date in the past.
- **Why it matters:** the only flowering forecast is wrong for three of four cuts, exactly the date the agent plans a cut around (the `gddToNextCut` readout is separately correct).
- **Exact fix:** base the projection on the current cycle. Persist the cycle start day in `flowerCutting` and project from it with `gddAccrued` remaining, or for stands with `flowerCutting` compute `day + ceil((gddTarget × STAGE_GDD_FRACTIONS.flowering − gddAccrued) / CALIBRATED_DAILY_GDD)`.
- **Positive regression scenario:** after cut 1 the published date is in the future and consistent with `gddToNextCut`; after cut 4 the stand is cleared.
- **Negative regression scenario:** first-cut and non-flower projections are bit-identical.

## NEW-03 (Low) — Per-crop flower budget charges the full cooler cost to each flower crop

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts:627` (`coolerCents: coolerCostCents(state)` inside `flowerEnterpriseBudget`), `:661-667` (aggregate adds it once via `byCrop[0]`), `:197-217` (`coolerCostCents` is not crop-specific).
- **Claim vs source:** `flowerEnterpriseBudget('cut_flowers')` and `flowerEnterpriseBudget('sunflower_flowers')` each subtract the entire cooler capital + operating spend, while `flowerEnterpriseObservation` counts it once. Per-crop margins therefore do not sum to the aggregate margin.
- **Why it matters:** the per-crop budget readout understates each crop's margin and can mislead enterprise choice.
- **Exact fix:** allocate the cooler cost once (split by bunches held/settled per crop, or expose it only on the aggregate row with a note).
- **Positive regression scenario:** per-crop margins sum to the aggregate margin.
- **Negative regression scenario:** the aggregate margin and the cooler ledger postings are unchanged.

## Enhancement pass summary

| ID | Disposition | Severity now | Fix assessment |
|---|---|---|---|
| CF-ECON-01 | Corrected (operating ~$4,000/yr -> ~$6,242/yr; labour precision) | High | Valid as written; must use the corrected cost and be applied once with OS-ECON-01 (same constants) |
| CF-COOL-01 | Confirmed | Medium | Valid as written; shares code with OS-COOL-01, apply one fix |
| CF-RAIN-01 | Confirmed | Medium | Valid; needs improvement (also feed flower-specific `daysBeforeMaturity`/wind); shared with OS-RAIN-01 |
| CF-INSURE-01 | Confirmed | Medium | Valid; add both flower ids in one change shared with OS-INSURE-01 |
| CF-OBS-01 | Confirmed | Medium | Valid; needs improvement (reuse one projected-quality helper for both flower crops, and fix NEW-01 first) |
| CF-SCL-01 | Corrected (cited lines) | Medium | Valid; shared with OS-SCL-01 |
| CF-OP-01 | Confirmed | Low | Valid (wire or delete); shared with OS-OP-01 |
| CF-GUIDE-01 | Confirmed | Low | Valid; shared with OS-GUIDE-01 |
| CF-NAME-01 | Confirmed | Low | Valid (either label) |
| NEW-01 | New | Medium | See above |
| NEW-02 | New | Medium | See above |
| NEW-03 | New | Low | See above |

Invalidated: none. Superseded: none. Needs-runtime: none new (all runtime behaviour remains not re-probed).
