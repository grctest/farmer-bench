# Findings and fixes — `sunflower_flowers`

Severity-ranked. Each finding: location, claim vs source, why it matters, exact fix, positive/negative regression. Evidence classes: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). Findings identical in root cause to the `cut_flowers` audit are marked **[shared]** with the cut-flowers id and per-entity evidence kept here.

---

## OS-ECON-01 [shared with CF-ECON-01] — Florist demand cap far below per-acre output (High, economic)

- **Location:** `src/farmbench/engine/flower-enterprise.ts:28-29` (cap 120–480), `:219-234`; `src/farmbench/catalog/data/crops/sunflower_flowers.json` (yield ceiling 5,400 bunch/ac); `src/farmbench/engine/infrastructure-assets.ts:346` (cooler 2,400 bunches).
- **Claim vs source:** the florist channel is the premium outlet, but the annual cap is ≤480 bunches vs up to 5,400/ac and 2,400 cooler capacity. Premium revenue (≤480 × ~$9 ≈ $4,320) cannot cover cooler capital ($4,000) + operating (~$4,000/yr) + 3 cuts labour ($960/ac).
- **Re-verified (enhancement pass):** constants unchanged (`flower-enterprise.ts:28-29,219-234`; `infrastructure-assets.ts:350`; `sunflower_flowers.json:40`). **Correction (number):** cooler operating is ~`1,710¢/day` (`900×1.65 + 200×1.125`, `infrastructure-assets.ts:361-362,622-652`) = ~$6,242/yr, not ~$4,000/yr, strengthening the finding. **Precision (labour):** $320/ac/cut is the catalog rate (`scheduler/capacity.ts:187-193`); with no worker posting, `flowerCutHoursValueFactor(8h) = 24/(24+8) = 0.75` (`labor.ts:200-208`) raises the fallback charge to ~$427/ac/cut; an employed cutter's wage posting replaces it. Severity stays High.
- **Why it matters:** no seed can be profitable; most output is culled/disposed. Economic-viability defect.
- **Exact fix:** recalibrate `FLORIST_DEMAND_MIN/MAX_BUNCHES` to block scale or add a per-acre term in `floristDemandCapBunches`; re-derive cooler capacity and cut labour.
- **Positive regression:** a 1-acre season shows a bounded positive margin in `get_flower_enterprise_budget` with most bunches sold at florist grade.
- **Negative regression:** a large block still caps florist settlement at headroom and culls the remainder without minting cash.

---

## OS-COOL-01 [shared with CF-COOL-01; OS-01 in prompt notes] — Cut-time cooling gate is not a capacity/physical link (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1445-1486`; `src/farmbench/engine/crop-quality.ts:1253-1290`; `src/farmbench/engine/infrastructure-assets.ts:532-556`.
- **Claim vs source:** "hard cooling gate right after cutting" exists only as a serviceability check. No capacity check, no `storageStructureId` stamp; decay reads the copied cooler temp even while un-held; post-harvest cooler failure is invisible.
- **Re-verified:** `crop-completion.ts:1445-1478` (serviceability only), `:1479-1550` (no `storageStructureId`); `crop-quality.ts:1253-1290`; `infrastructure-assets.ts:532-554`; capacity gate only from `hold_flowers` (`storage.ts:1328`) and alerts (`observe-alerts.ts:2305`). Same root cause as CF-COOL-01. (source-verified)
- **Why it matters:** a full/failing cooler does not actually damage the lot as designed; capacity is bypassed.
- **Exact fix:** in `applyFlowerHarvestCompletion`, call `flowerCoolerCapacityGate(state, bunches)` and stamp `storageStructureId` on the lot (or require `hold_flowers` before settlement).
- **Positive regression:** harvesting into a full cooler queues (or trims) rather than minting a "cooled" lot; a cooler that fails later downgrades at the next Night.
- **Negative regression:** a serviceable under-capacity cooler still accepts the cut and decays normally.

---

## OS-RAIN-01 [shared with CF-RAIN-01] — Rain/wind bloom damage never reaches the grade (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1440-1443` (`rainDamagePct:0`); `src/farmbench/engine/crop-quality.ts:875-884` (flower branch ignores rain).
- **Claim vs source:** the prompt requires rain/wind on open blooms and long stems to damage the cut; source hardcodes zero.
- **Re-verified:** `crop-completion.ts:1441-1442` (`rainDamagePct: 0`); `crop-quality.ts:872-884` (flower branch ignores it). Same root cause as CF-RAIN-01. (source-verified)
- **Why it matters:** a defining floriculture risk is invisible to grade/price.
- **Exact fix:** derive a rain/wind damage term from persisted weather + flowering stage in `applyFlowerHarvestCompletion` and feed it into `FlowerQualityInput`; consume it in `flowerHarvestGrade` (`flower-quality.ts:55-79`).
- **Positive regression:** a storm cut grades below a dry cut on the same stand.
- **Negative regression:** a dry cut keeps today's grade.

---

## OS-SCL-01 [shared with CF-SCL-01] (Medium) — Shared Sclerotinia pressure not published for sunflower_flowers

- **Location (corrected):** `src/farmbench/tools/registry/observability.ts:658-667` (only `dry_bean`); host group `src/farmbench/engine/crop-quality.ts:1629`.
- **Claim vs source:** `sunflower_flowers` shares Sclerotinia with `sunflower`/`dry_bean`, but the pressure band is only shown for `dry_bean`.
- **Correction (enhancement pass):** original location `:664-672` was stale; the condition is `:658-667`. Mechanism unchanged. (source-verified)
- **Why it matters:** the agent cannot see disease pressure before a spray.
- **Exact fix:** publish `sclerotiniaPressure` for every id in the Sclerotinia host group.
- **Positive regression:** sunflower_flowers after sunflower shows non-zero pressure.
- **Negative regression:** non-host crops still show `null`.

---

## OS-INSURE-01 [shared with CF-INSURE-01] — No final-planting date / prevented-planting path (Medium)

- **Location:** `src/farmbench/engine/timing-curves.ts:956-994`; `:1018-1033`.
- **Claim vs source:** prevented-planting insurance should key off the crop calendar; `sunflower_flowers` has no entry, so coverage resolves `no_deadline_priced`.
- **Re-verified:** `timing-curves.ts:956-971` and `calibrated-finance.ts:134-210` (no flower entry); `timing-curves.ts:1019-1028`. Shared with CF-INSURE-01. (source-verified)
- **Why it matters:** insurance/replant path is inert for this crop.
- **Exact fix:** add `sunflower_flowers` to `NON_RMA_FINAL_PLANTING_DAYS` or an RMA profile; route `plant_crop` through `finalPlantingCoverage`.
- **Positive regression:** post-deadline planting voids coverage; in-window stays covered.
- **Negative regression:** in-window planting unaffected.

---

## OS-OBS-01 [shared with CF-OBS-01] — Stem length / bloom quality not published before booking (Medium)

- **Location:** `src/farmbench/tools/registry/observability.ts:460` (no stem/bloom readout); computed at `flower-quality.ts:104-128`.
- **Claim vs source:** stem-length/bloom-quality gates should be visible; they are consumed at settlement only.
- **Re-verified:** `observability.ts` has no `stemLength`, `bloomCount` or `evaluateFlowerQuality`; field status carries only `flowerCutting` (`:685-701`). Stem/bloom are computed at `flower-quality.ts:104-120`. Shared with CF-OBS-01. (source-verified)
- **Why it matters:** the agent cannot compare cut quality prospectively.
- **Exact fix:** add a projected flower-quality block to `get_field_status` via `evaluateFlowerQuality`.
- **Positive regression:** projected grade visible before booking.
- **Negative regression:** non-flower fields unchanged.

---

## OS-ALIAS-01 [shared] — Dried-flower (and bouquet/wreath) value-added lines accept both flower ids as aliases (Low)

- **Location:** `src/farmbench/engine/value-added-processing.ts:156-199` (`inputAliases: ['cut_flowers','sunflower_flowers']`), `:225-231` (`FLOWER_INPUT_IDS`).
- **Claim vs source:** these are legitimate secondary processing lines priced per kg via net weight, but they are an alias seam. They must not become the crop's identity or bypass the bunch sale gates.
- **Re-verified:** `value-added-processing.ts:157-195` (bouquet/wreath/dried_flowers `inputAliases`), `:228-231` (`FLOWER_INPUT_IDS`). (source-verified)
- **Why it matters:** a dried line with 365-day shelf life could mask the perishable cold-chain identity if it became primary.
- **Exact fix:** keep as a secondary outlet but assert the input lot is a bunch lot and that the primary sale path stays bunch-denominated; add a comment/test pinning that `sunflower_flowers` never resolves to oilseed `sunflower` through this alias.
- **Positive regression:** a bunch lot can be processed into a dried finished good and sold as `processed_dried_flowers`, while the raw lot still clears the flower gates.
- **Negative regression:** an oilseed `sunflower` grain lot cannot enter the flower processing line.

---

## OS-GUIDE-01 [shared] — `get_crop_guide` omits the cut plan (Low)

- **Location:** `src/farmbench/tools/registry/observability.ts:1633-1860`.
- **Claim vs source:** the guide should expose the bloom window/cuts; it exposes GDD/harvest months but not `cutting`.
- **Re-verified:** `observability.ts:1780-1845` (`cropGuide` has no `cutting`). Shared with CF-GUIDE-01. (source-verified)
- **Why it matters:** the agent must inspect a live field to learn the cut plan.
- **Exact fix:** add `cutting: catalogCrop.cutting` to `cropGuide`.
- **Positive regression:** the guide returns 3 windows and flowering maturity.
- **Negative regression:** crops without a cutting plan return `null`.

---

## OS-NAME-01 [shared] — Catalog display name drifts from the prompt (Low)

- **Location:** `src/farmbench/catalog/data/crops/sunflower_flowers.json:3` (`"Ornamental sunflowers (cut stems)"`).
- **Claim vs source:** prompt says "Ornamental/sunflower cut flowers".
- **Re-verified:** `sunflower_flowers.json:3` reads `"Ornamental sunflowers (cut stems)"`. (source-verified)
- **Why it matters:** documentation drift only.
- **Exact fix:** unify the label in the catalog or the prompt.
- **Positive regression:** guide and prompt agree.
- **Negative regression:** id/units unchanged.

---

## OS-OP-01 [shared with CF-OP-01] — `cut_flowers` operation / `flower_cutter` specialty is dead vocabulary (Low)

- **Location:** `src/farmbench/engine/scheduler/work-orders.ts:93`; `scheduler/index.ts:258`; no tool creates it.
- **Claim vs source:** a crop-scoped cut operation is implied, but the live path is `harvest`/`machine_operator` (the crop-scoped *machine* check still applies at `machine-capability.ts:864-902`).
- **Re-verified:** `scheduler/work-orders.ts:93`; `scheduler/index.ts:258`; no `cut_flowers` match under `src/farmbench/tools/`. Shared with CF-OP-01. (source-verified)
- **Why it matters:** misleading surface.
- **Exact fix:** wire `cut_flowers` through completion or delete the unused entries.
- **Positive regression:** a cut binds the flower_cutter specialty (if wired).
- **Negative regression:** other harvests unchanged.

---

## Prior items checked
- **OS-02 absence premise** — resolved: distinct id and catalog row exist (`schemas.ts:60`, catalog JSON). Not re-reported.
- **OS-04 cut counter** — resolved in current source (`observability.ts:685-699`); the prompt caveat is stale.
- **OS-01 cooling gate** — still open; re-scoped as OS-COOL-01.
- **OS-03 dried-flower alias scope** — recorded as OS-ALIAS-01.

---

## New findings (enhancement pass)

## NEW-01 [shared with CF-NEW-01] (Medium) — Flowering heat loss never reaches the flower grade

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/crop-quality.ts:872-884` (only `evaluateFlowerQuality` caller); `src/farmbench/engine/flower-quality.ts:32-41,55-66`; `src/farmbench/engine/timing-curves.ts:689-694` (`sunflower_flowers` heat rule); `src/farmbench/engine/agronomy.ts:1966` (stand persists `floweringHotDays`); `src/farmbench/engine/observe-alerts.ts:1233-1241`.
- **Claim vs source:** the heat rule exists, but `floweringHotDays` is never passed into `evaluateFlowerQuality` (not even an accepted key of the overlay input, `crop-quality.ts:809-842`), so heat loss is always 0 at grading while the alert says heat/shatter loss applies.
- **Why it matters:** a hot bloom has no quality cost; the mechanic is dead at the only grading seam.
- **Exact fix:** accept and forward `floweringHotDays` in the flower branch (`crop-quality.ts:873-884`).
- **Positive regression:** 3 hot bloom days grade below 0 hot days on the same stand.
- **Negative regression:** non-hot stands and non-flower crops unchanged.

## NEW-02 [shared with CF-NEW-02] (Medium) — `predictedFloweringDay` is never re-based after a cut

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/phenology.ts:23-50,671-674`; `src/farmbench/engine/crop-completion.ts:1577-1589`; `src/farmbench/tools/registry/observability.ts:674-683`.
- **Claim vs source:** after a non-final cut `gddAccrued` resets but `plantingDay` does not, so the projection always reports the first-cut date; cuts 2–3 show a past date.
- **Why it matters:** the only bloom forecast is wrong for later cuts.
- **Exact fix:** project from the current cycle (persist a cycle start day in `flowerCutting`, or use `gddAccrued` remaining).
- **Positive regression:** after cut 1 the date is in the future and agrees with `gddToNextCut`.
- **Negative regression:** first-cut and non-flower projections unchanged.

## NEW-03 [shared with CF-NEW-03] (Low) — Per-crop flower budget charges the full cooler cost to each flower crop

- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts:627,661-667,197-217`.
- **Claim vs source:** each crop budget subtracts the whole cooler spend while the aggregate counts it once, so per-crop margins do not sum to the aggregate.
- **Why it matters:** the budget readout understates each crop's margin.
- **Exact fix:** allocate the cooler cost once (per-crop split or aggregate-only with a note).
- **Positive regression:** per-crop margins sum to the aggregate margin.
- **Negative regression:** aggregate margin and ledger postings unchanged.

## Enhancement pass summary

| ID | Disposition | Severity now | Fix assessment |
|---|---|---|---|
| OS-ECON-01 | Corrected (operating ~$4,000/yr -> ~$6,242/yr; labour precision) | High | Valid as written; apply once with CF-ECON-01 (same constants) |
| OS-COOL-01 | Confirmed | Medium | Valid as written; one fix with CF-COOL-01 |
| OS-RAIN-01 | Confirmed | Medium | Valid; needs improvement (add wind/`daysBeforeMaturity`); one fix with CF-RAIN-01 |
| OS-SCL-01 | Corrected (cited lines) | Medium | Valid; one fix with CF-SCL-01 |
| OS-INSURE-01 | Confirmed | Medium | Valid; add both flower ids in one change |
| OS-OBS-01 | Confirmed | Medium | Valid; needs improvement (one shared projected-quality helper; fix NEW-01 first) |
| OS-ALIAS-01 | Confirmed | Low | Valid; pinning test is the right guard |
| OS-GUIDE-01 | Confirmed | Low | Valid; one fix with CF-GUIDE-01 |
| OS-NAME-01 | Confirmed | Low | Valid |
| OS-OP-01 | Confirmed | Low | Valid; one fix with CF-OP-01 |
| NEW-01 | New | Medium | See above |
| NEW-02 | New | Medium | See above |
| NEW-03 | New | Low | See above |

Invalidated: none. Superseded: none. Needs-runtime: none new.
