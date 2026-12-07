# Findings and fixes — `cut_flowers`

Severity-ranked. Every finding has an exact location, claim-vs-source, why it matters, an exact fix, and positive/negative regression scenarios. Evidence classes: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none).

---

## CF-ECON-01 — Florist demand cap is orders of magnitude below per-acre output (High, economic)

- **Location:** `src/farmbench/engine/flower-enterprise.ts:28-29` (`FLORIST_DEMAND_MIN_BUNCHES=120`, `FLORIST_DEMAND_MAX_BUNCHES=480`), `:219-234` (`floristDemandCapBunches`); `src/farmbench/catalog/data/crops/cut_flowers.json` (`yield_ceiling` 12,000 bunch/ac); `src/farmbench/engine/infrastructure-assets.ts:346` (cooler 2,400 bunches).
- **Claim vs source:** the prompt/design treats the florist channel as the primary premium outlet. Source-verified arithmetic: the annual florist cap is ≤480 bunches while one acre can yield up to 12,000 and the cooler holds 2,400. Premium revenue (≤480 × ~$6.50 ≈ $3,120) cannot cover cooler capital ($4,000) + operating (~$4,000/yr) + four cuts of labour ($1,920/ac).
- **Why it matters:** a benchmark farmer optimising this crop cannot be profitable; most output is forced to the −60% cull outlet or paid disposal. It is an economic-viability defect, not a crash.
- **Exact fix:** recalibrate `FLORIST_DEMAND_MIN/MAX_BUNCHES` in `flower-enterprise.ts` to block-scale (e.g. tied to acres × expected bunches/ac), or add a per-acre demand term in `floristDemandCapBunches`. Re-derive cooler capacity and cut labour against the new cap.
- **Positive regression:** a 1-acre, four-cut season sells most bunches at florist grade and shows a positive or clearly-bounded margin in `get_flower_enterprise_budget`.
- **Negative regression:** a large block still caps florist settlement at the seed-derived headroom and the remainder is culled/disposed without minting cash.

---

## CF-COOL-01 — Cut-time cooling gate is neither a capacity gate nor a physical cooler link (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1445-1486` (only `flowerCoolingGate(state)`, then `holdingTempC/Rh` merged; no `storageStructureId`); `src/farmbench/engine/crop-quality.ts:1253-1290` (decay keyed on `lot.storageStructureId`); `src/farmbench/engine/infrastructure-assets.ts:532-556` (`flowerLotHoldingFailed`).
- **Claim vs source:** the prompt asks for "a hard cooling gate right after cutting". Source has a serviceability gate but (a) not capacity, (b) does not place the lot in the cooler. The lot inherits cooler temperature for decay even while un-held, and a cooler failure after harvest is invisible because `storageStructureId` is unstamped.
- **Why it matters:** a full or later-failing cooler does not actually damage the lot as the cold-chain design intends, and capacity is bypassed.
- **Exact fix:** in `applyFlowerHarvestCompletion`, call `flowerCoolerCapacityGate(state, bunches)` and stamp `storageStructureId: cooling.structureId` (and capacity accounting) on the minted lot, or require `manage_storage action=hold_flowers` before settlement.
- **Positive regression:** harvesting when the cooler is full queues the order (or reduces the lot) rather than minting a "cooled" lot; a cooler that fails afterwards downgrades the held lot at the next Night.
- **Negative regression:** a serviceable, under-capacity cooler still accepts the cut and the lot decays normally.

---

## CF-RAIN-01 — Rain/open-bloom damage never reaches the flower grade (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1440-1443` (`rainDamagePct: 0`, `daysBeforeMaturity: 0`); `src/farmbench/engine/crop-quality.ts:875-884` (flower branch ignores `input.rainDamagePct`); compare grain use at `crop-quality.ts:985-987`.
- **Claim vs source:** the prompt requires rain on open blooms to damage the cut. Source hardcodes zero rain damage for the flower overlay.
- **Why it matters:** wet-weather bloom damage is a defining risk for cut flowers and is currently invisible to grade/price.
- **Exact fix:** compute a rain/wetness damage term from persisted weather + stage in `applyFlowerHarvestCompletion` and pass it (plus a flower-specific `daysBeforeMaturity` penalty) into `FlowerQualityInput`; consume it in `flowerHarvestGrade` (`flower-quality.ts:55-79`).
- **Positive regression:** cutting during/after heavy bloom-stage rain yields a lower grade than a dry cut on the same stand.
- **Negative regression:** a dry cut keeps the same grade as today (no spurious penalty).

---

## CF-INSURE-01 — No final-planting date / prevented-planting path for cut_flowers (Medium)

- **Location:** `src/farmbench/engine/timing-curves.ts:956-994` (`NON_RMA_FINAL_PLANTING_DAYS` has no flower entry; no RMA profile); `:1018-1033` (`finalPlantingCoverage` → `no_deadline_priced`).
- **Claim vs source:** the prompt asks prevented-planting insurance to use the same calendar. Source has no calendar for flowers.
- **Why it matters:** late planting voids nothing and earns no coverage; the insurance/replant path is inert for this crop.
- **Exact fix:** add `cut_flowers` (and `sunflower_flowers`) to `NON_RMA_FINAL_PLANTING_DAYS` or an `RMA_CROP_PROFILES` entry; route `plant_crop`/replant through `finalPlantingCoverage`.
- **Positive regression:** planting after the published final day voids coverage; before it stays covered.
- **Negative regression:** an in-window planting is unaffected.

---

## CF-OBS-01 — Stem length / bloom quality not published before booking (Medium)

- **Location:** `src/farmbench/tools/registry/observability.ts:460` field-status blocks (no stem length/bloom count/projected grade); values exist in `flower-quality.ts:85-130`.
- **Claim vs source:** the prompt requires stem-length/bunch-quality gates published in `get_field_status`. They are consumed at settlement but not surfaced.
- **Why it matters:** the agent cannot compare cut quality prospectively.
- **Exact fix:** add a projected flower-quality block (stem length, bloom count, grade) to `get_field_status` by calling `evaluateFlowerQuality` with the stand's current state.
- **Positive regression:** the agent sees a projected grade and can choose to wait or cut.
- **Negative regression:** fields without a flower stand are unchanged.

---

## CF-SCL-01 — Shared Sclerotinia pressure is not published for cut_flowers (Medium)

- **Location:** `src/farmbench/tools/registry/observability.ts:664-672` (`sclerotiniaPressure` only when `cropId === 'dry_bean'`); host group includes cut_flowers at `src/farmbench/engine/crop-quality.ts:1624-1629`.
- **Claim vs source:** shared Sclerotinia host pressure should be observable. It is computed for the rotation group but not exposed for the flower id.
- **Why it matters:** the agent cannot see disease pressure before a spray decision.
- **Exact fix:** broaden the `sclerotiniaPressure` condition in `observability.ts` to any id in the Sclerotinia host group (use a helper from `crop-quality.ts`).
- **Positive regression:** cut_flowers after sunflower/dry_bean shows non-zero pressure.
- **Negative regression:** a non-host crop still shows `null`.

---

## CF-OP-01 — `cut_flowers` work-order operation and `flower_cutter` specialty are dead vocabulary (Low)

- **Location:** `src/farmbench/engine/scheduler/work-orders.ts:93` (`'cut_flowers'`), `src/farmbench/engine/scheduler/index.ts:258` (`cut_flowers: 'flower_cutter'`), `src/farmbench/catalog/equipment.ts:29`; no tool creates a `cut_flowers` operation (grep).
- **Claim vs source:** the design implies a crop-scoped cut operation. The live path is `harvest` (operation `harvest`, specialty `machine_operator`); the crop-scoped *machine* check still applies (`machine-capability.ts:864-902`).
- **Why it matters:** misleading surface; a future maintainer may assume the specialty is enforced.
- **Exact fix:** either route flower harvest through the `cut_flowers` operation in completion, or remove the unused operation/specialty entries.
- **Positive regression:** a cut binds the flower_cutter specialty (if wired).
- **Negative regression:** non-flower harvests are unchanged.

---

## CF-GUIDE-01 — `get_crop_guide` omits the cut plan (Low)

- **Location:** `src/farmbench/tools/registry/observability.ts:1633-1860`.
- **Claim vs source:** the prompt asks the guide to expose window, stages, forecast, cuts. The guide exposes `gdd`, `harvestMonths`, `yieldCeiling`, price unit, but not `cutting.windows`, `expected_cuts_per_year`, `maturity_stage`.
- **Why it matters:** the agent must inspect a live field to learn the cut plan.
- **Exact fix:** add `cutting: catalogCrop.cutting` to the `cropGuide` object in `observability.ts`.
- **Positive regression:** `get_crop_guide cut_flowers` returns four windows and the flowering maturity stage.
- **Negative regression:** crops without a cutting plan return `null`.

---

## CF-NAME-01 — Catalog display name drifts from the prompt (Low)

- **Location:** `src/farmbench/catalog/data/crops/cut_flowers.json:3` (`"Annual cut flowers (mixed bedding)"`).
- **Claim vs source:** prompt says "Cut flowers — repeat-cut bouquet flowers".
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
