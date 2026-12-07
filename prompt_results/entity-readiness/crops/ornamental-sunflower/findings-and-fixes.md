# Findings and fixes — `sunflower_flowers`

Severity-ranked. Each finding: location, claim vs source, why it matters, exact fix, positive/negative regression. Evidence classes: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). Findings identical in root cause to the `cut_flowers` audit are marked **[shared]** with the cut-flowers id and per-entity evidence kept here.

---

## OS-ECON-01 [shared with CF-ECON-01] — Florist demand cap far below per-acre output (High, economic)

- **Location:** `src/farmbench/engine/flower-enterprise.ts:28-29` (cap 120–480), `:219-234`; `src/farmbench/catalog/data/crops/sunflower_flowers.json` (yield ceiling 5,400 bunch/ac); `src/farmbench/engine/infrastructure-assets.ts:346` (cooler 2,400 bunches).
- **Claim vs source:** the florist channel is the premium outlet, but the annual cap is ≤480 bunches vs up to 5,400/ac and 2,400 cooler capacity. Premium revenue (≤480 × ~$9 ≈ $4,320) cannot cover cooler capital ($4,000) + operating (~$4,000/yr) + 3 cuts labour ($960/ac).
- **Why it matters:** no seed can be profitable; most output is culled/disposed. Economic-viability defect.
- **Exact fix:** recalibrate `FLORIST_DEMAND_MIN/MAX_BUNCHES` to block scale or add a per-acre term in `floristDemandCapBunches`; re-derive cooler capacity and cut labour.
- **Positive regression:** a 1-acre season shows a bounded positive margin in `get_flower_enterprise_budget` with most bunches sold at florist grade.
- **Negative regression:** a large block still caps florist settlement at headroom and culls the remainder without minting cash.

---

## OS-COOL-01 [shared with CF-COOL-01; OS-01 in prompt notes] — Cut-time cooling gate is not a capacity/physical link (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1445-1486`; `src/farmbench/engine/crop-quality.ts:1253-1290`; `src/farmbench/engine/infrastructure-assets.ts:532-556`.
- **Claim vs source:** "hard cooling gate right after cutting" exists only as a serviceability check. No capacity check, no `storageStructureId` stamp; decay reads the copied cooler temp even while un-held; post-harvest cooler failure is invisible.
- **Why it matters:** a full/failing cooler does not actually damage the lot as designed; capacity is bypassed.
- **Exact fix:** in `applyFlowerHarvestCompletion`, call `flowerCoolerCapacityGate(state, bunches)` and stamp `storageStructureId` on the lot (or require `hold_flowers` before settlement).
- **Positive regression:** harvesting into a full cooler queues (or trims) rather than minting a "cooled" lot; a cooler that fails later downgrades at the next Night.
- **Negative regression:** a serviceable under-capacity cooler still accepts the cut and decays normally.

---

## OS-RAIN-01 [shared with CF-RAIN-01] — Rain/wind bloom damage never reaches the grade (Medium)

- **Location:** `src/farmbench/engine/crop-completion.ts:1440-1443` (`rainDamagePct:0`); `src/farmbench/engine/crop-quality.ts:875-884` (flower branch ignores rain).
- **Claim vs source:** the prompt requires rain/wind on open blooms and long stems to damage the cut; source hardcodes zero.
- **Why it matters:** a defining floriculture risk is invisible to grade/price.
- **Exact fix:** derive a rain/wind damage term from persisted weather + flowering stage in `applyFlowerHarvestCompletion` and feed it into `FlowerQualityInput`; consume it in `flowerHarvestGrade` (`flower-quality.ts:55-79`).
- **Positive regression:** a storm cut grades below a dry cut on the same stand.
- **Negative regression:** a dry cut keeps today's grade.

---

## OS-SCL-01 [shared with CF-SCL-01] — Shared Sclerotinia pressure not published for sunflower_flowers (Medium)

- **Location:** `src/farmbench/tools/registry/observability.ts:664-672` (only `dry_bean`); host group `src/farmbench/engine/crop-quality.ts:1624-1629`.
- **Claim vs source:** `sunflower_flowers` shares Sclerotinia with `sunflower`/`dry_bean`, but the pressure band is only shown for `dry_bean`.
- **Why it matters:** the agent cannot see disease pressure before a spray.
- **Exact fix:** publish `sclerotiniaPressure` for every id in the Sclerotinia host group.
- **Positive regression:** sunflower_flowers after sunflower shows non-zero pressure.
- **Negative regression:** non-host crops still show `null`.

---

## OS-INSURE-01 [shared with CF-INSURE-01] — No final-planting date / prevented-planting path (Medium)

- **Location:** `src/farmbench/engine/timing-curves.ts:956-994`; `:1018-1033`.
- **Claim vs source:** prevented-planting insurance should key off the crop calendar; `sunflower_flowers` has no entry, so coverage resolves `no_deadline_priced`.
- **Why it matters:** insurance/replant path is inert for this crop.
- **Exact fix:** add `sunflower_flowers` to `NON_RMA_FINAL_PLANTING_DAYS` or an RMA profile; route `plant_crop` through `finalPlantingCoverage`.
- **Positive regression:** post-deadline planting voids coverage; in-window stays covered.
- **Negative regression:** in-window planting unaffected.

---

## OS-OBS-01 [shared with CF-OBS-01] — Stem length / bloom quality not published before booking (Medium)

- **Location:** `src/farmbench/tools/registry/observability.ts:460` (no stem/bloom readout); computed at `flower-quality.ts:104-128`.
- **Claim vs source:** stem-length/bloom-quality gates should be visible; they are consumed at settlement only.
- **Why it matters:** the agent cannot compare cut quality prospectively.
- **Exact fix:** add a projected flower-quality block to `get_field_status` via `evaluateFlowerQuality`.
- **Positive regression:** projected grade visible before booking.
- **Negative regression:** non-flower fields unchanged.

---

## OS-ALIAS-01 [shared] — Dried-flower (and bouquet/wreath) value-added lines accept both flower ids as aliases (Low)

- **Location:** `src/farmbench/engine/value-added-processing.ts:156-199` (`inputAliases: ['cut_flowers','sunflower_flowers']`), `:225-231` (`FLOWER_INPUT_IDS`).
- **Claim vs source:** these are legitimate secondary processing lines priced per kg via net weight, but they are an alias seam. They must not become the crop's identity or bypass the bunch sale gates.
- **Why it matters:** a dried line with 365-day shelf life could mask the perishable cold-chain identity if it became primary.
- **Exact fix:** keep as a secondary outlet but assert the input lot is a bunch lot and that the primary sale path stays bunch-denominated; add a comment/test pinning that `sunflower_flowers` never resolves to oilseed `sunflower` through this alias.
- **Positive regression:** a bunch lot can be processed into a dried finished good and sold as `processed_dried_flowers`, while the raw lot still clears the flower gates.
- **Negative regression:** an oilseed `sunflower` grain lot cannot enter the flower processing line.

---

## OS-GUIDE-01 [shared] — `get_crop_guide` omits the cut plan (Low)

- **Location:** `src/farmbench/tools/registry/observability.ts:1633-1860`.
- **Claim vs source:** the guide should expose the bloom window/cuts; it exposes GDD/harvest months but not `cutting`.
- **Why it matters:** the agent must inspect a live field to learn the cut plan.
- **Exact fix:** add `cutting: catalogCrop.cutting` to `cropGuide`.
- **Positive regression:** the guide returns 3 windows and flowering maturity.
- **Negative regression:** crops without a cutting plan return `null`.

---

## OS-NAME-01 [shared] — Catalog display name drifts from the prompt (Low)

- **Location:** `src/farmbench/catalog/data/crops/sunflower_flowers.json:3` (`"Ornamental sunflowers (cut stems)"`).
- **Claim vs source:** prompt says "Ornamental/sunflower cut flowers".
- **Why it matters:** documentation drift only.
- **Exact fix:** unify the label in the catalog or the prompt.
- **Positive regression:** guide and prompt agree.
- **Negative regression:** id/units unchanged.

---

## OS-OP-01 [shared with CF-OP-01] — `cut_flowers` operation / `flower_cutter` specialty is dead vocabulary (Low)

- **Location:** `src/farmbench/engine/scheduler/work-orders.ts:93`; `scheduler/index.ts:258`; no tool creates it.
- **Claim vs source:** a crop-scoped cut operation is implied, but the live path is `harvest`/`machine_operator` (the crop-scoped *machine* check still applies at `machine-capability.ts:864-902`).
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
