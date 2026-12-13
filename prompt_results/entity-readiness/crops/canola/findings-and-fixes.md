# Findings and fixes - canola

All findings are **source-verified** against the current `/workspace/farmer-bench` tree. No runtime probe was performed. Severity: Critical / High / Medium / Low as defined in the prompt.

Counts: 0 Critical, 0 High, 4 Medium, 3 Low.

---

## CAN-01 - Zoned harvest settlement omits the pollination value factor

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:250-690` (`settleZonedHarvest`), especially `:640-660` (`valueFactor`).
- **Claim vs current source:** The whole-field harvest (`crop-completion-harvest.ts:1199`, `:1254`) applies `canonicalPollinationFactor` and multiplies it (plus `beeHazardYieldFactor`) into the settled value. The zoned settlement composes `valueFactor = quality x disease x sprout x overN x contract` with no pollination term and no bee hazard.
- **Why it matters:** The default opening fields carry zones, so canola's `fs25_boosted` pollination response is silently absent on the default path: buying or placing hives does not lift the harvested value, and a bloom insecticide with hives is not penalised there.
- **Exact fix:** In `settleZonedHarvest`, compute `canonicalPollinationFactor` with the same effective hive count (`effectiveHives` + `rentedHivesForField`) and local weather as the whole-field path, multiply it into `valueFactor`, and fold in `beeHazardYieldFactor` when an insecticide was applied at flowering with foraging colonies.
- **Positive regression:** with 20 hives on a flowering 40-acre canola zone, the zoned lot's value factor equals the whole-field path's for the same stand.
- **Negative regression:** a zone with no hives and no bloom spray keeps its current factor.

---

## CAN-02 - No hive-rental path for a grower without an apiary; owned hives are not field-scoped

- **Severity:** Medium
- **Location:** `src/farmbench/tools/livestock/registry-apiary-contracts.ts:59-180` (`pollinationOffers`); `src/farmbench/engine/bees.ts:793-837` (`effectiveHives`, `rentedHivesForField`).
- **Claim vs current source:** `pollinationOffers` returns no offers when the farm has no live colonies (`maxHives === 0`), and no tool sells hive service. `effectiveHives` counts every farm colony for every field; only contracted colonies are mapped to a field through `apiarySeams`.
- **Why it matters:** A canola-only agent cannot arrange pollination at all, and an apiary owner gets identical hive credit on every field regardless of placement.
- **Exact fix:** Add a hive-rental booking (cash debit, field-scoped hive credit) or allow a crop owner to accept pollination offers backed by NPC colonies; scope owned-hive credit to colonies assigned near/on the field.
- **Positive regression:** a grower without an apiary pays for 20 hives at bloom and sees the pollination factor rise; a hive on field A no longer lifts field B.
- **Negative regression:** without payment/hives the factor is neutral; the owner's colonies still count once.

---

## CAN-03 - Canola has no pest/disease profile

- **Severity:** Medium
- **Location:** `src/farmbench/engine/pests.ts:349-500` (`PEST_PROFILES`); `:1250-1291` (`CROP_SPRAY_WINDOWS`).
- **Claim vs current source:** No profile names `canola`; `profileForCropState('canola', ...)` returns undefined; there is no canola harvest disease branch or canola spray window.
- **Why it matters:** Sclerotinia stem rot, blackleg and flea beetle - the crop's defining disease/insect risks - never occur. Pest quality stays neutral, no pest alerts fire, and a fungicide/insecticide decision has no disease target. This is a material coverage gap for an entity audit whose prompt asks about the weather/disease that makes or breaks the crop.
- **Exact fix:** Add a provisional canola disease profile (Sclerotinia stem rot, flowering-susceptible) and a canola spray window mirroring dry bean's protectant timing, plus a harvest disease branch reusing `sclerotiniaDiseasePressure`/`sclerotiniaTimingGrade`; tag magnitudes `estimate/low`.
- **Positive regression:** a wet flowering canola field raises a `spray_field` alert and an unsprayed stand loses grade at harvest.
- **Negative regression:** a dry, uninfected field keeps quality 1 and no alert.

---

## CAN-04 - `canola_oil` oil-quality/FFA spec is declared but not gated

- **Severity:** Medium
- **Location:** `src/farmbench/engine/specialty-contracts.ts:920-950` (`canola_oil` terms); `:1194-1265` (`specialtyIdentityGates`); `src/farmbench/tools/registry/markets-specialty.ts:1100-1240`.
- **Claim vs current source:** The programme requires an `oil_quality_spec` document and states oil/free-fatty-acid results must be inside the buyer band, but no code reads an oil or FFA value; gates cover approved SKU, isolation, cleanout, off-type, refuge and audit only.
- **Why it matters:** The specialty oil premium can be earned on identity paperwork alone, without the quality evidence the programme advertises.
- **Exact fix:** Add an `oilQualityMet` gate fed by persisted lot/lab evidence (oil and FFA percentages from a record, never a caller argument), require the `oil_quality_spec` document, and refuse with `IDENTITY_GATES_FAILED` when it is missing or out of band.
- **Positive regression:** an in-band lot passes and earns the premium.
- **Negative regression:** an out-of-band lot fails, and a caller-supplied oil value is ignored/echoed.

---

## CAN-05 - Three provisional seed-cost authorities disagree by ~1.4-1.6x

- **Severity:** Low
- **Location:** `catalog/data/products/seed.json` (`seed-canola` 850 c/lb); `src/farmbench/engine/varieties.ts:161-186` (6,400/7,600 c/ac); `src/farmbench/catalog/economics.ts` (`FLOOR_PRICED_SEED_COST_SHARE`).
- **Claim vs current source:** At 5.5 lb/ac the SKU is 4,675 c/ac, the variety rows are 6,400/7,600 c/ac and the 10%-of-gross floor is ~6,300 c/ac. All are `estimate/low`.
- **Why it matters:** The purchase path charges the SKU, so advisory reads quote a materially different seed bill (7.4% vs 10-12% of gross).
- **Exact fix:** Calibrate one per-acre seed cost and have the variety rows and economics floor read it; until then, publish the SKU per-acre cost beside the variety cost in `get_crop_guide`.
- **Positive regression:** a 5.5 lb/ac planting charges exactly the published per-acre cost and the guide quotes it.
- **Negative regression:** an unpriced seed still falls back to the 10% floor.

---

## CAN-06 - `get_field_status` has no generic next-enabling-tool for the annual crop lifecycle

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/observability.ts:497-1222` (`getFieldStatus`).
- **Claim vs current source:** Only block-specific hints exist; there is no lifecycle `nextTool`.
- **Why it matters:** A text-only agent must infer the next action from stage and alerts.
- **Exact fix:** Add a derived `nextTool` per field row (`plant_field`, `spray_field`, `fertilise_field`, `manage_bees`, `harvest_field`, `terminate_crop`) validated through `validateRegisteredToolReference`.
- **Positive regression:** a mature canola row returns `harvest_field`; a flowering row with a pollination deficit returns `manage_bees`.
- **Negative regression:** a bare field returns `plant_field` and no hint names an unregistered tool.

---

## CAN-07 - Canola and sunflower both host Sclerotinia in reality but share no pathogen host group

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts:1608-1646` (`ROTATION_PATHOGEN_HOST_GROUPS`).
- **Claim vs current source:** `sunflower`, `dry_bean`, `sunflower_flowers` and `cut_flowers` map to `sclerotinia`; `canola` is absent, so rotation pressure after canola is same-crop-only and a sunflower-canola rotation gets no shared-inoculum penalty.
- **Why it matters:** The shared Sclerotinia pressure the engine models for sunflower/dry bean is not extended to canola, understating rotation risk for a real canola disease.
- **Exact fix:** Decide explicitly: either add `canola: 'sclerotinia'` (and a matching harvest branch) or document that canola's Sclerotinia is deliberately unmodelled. If added, keep `ROTATION_INTERVAL_YEARS.canola = 2`.
- **Positive regression:** after a sunflower crop, a canola crop reports non-zero `rotationPathogenPressure`.
- **Negative regression:** a canola-after-corn field reports zero shared pressure.

---

## Shared positive regression scenarios

- A full canola year on a fixed seed completes: plant -> grow -> harvest in bushels -> store -> dry -> sell, with a balanced ledger and reconciling NAV.
- Replaying the same seed and calls yields identical state hashes.
- A second canola crop in year 3 harvests a distinct year-stamped zoned lot.

## Shared negative regression scenarios

- A caller price never changes canola sale cash.
- A preceding soybean/alfalfa/cover mix never adds the legume N credit or the +2% rotation quality credit to canola.
- An ornamental bunch cannot enter the grain header or elevator.
