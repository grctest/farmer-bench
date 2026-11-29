# Findings and fixes — Ornamental/sunflower cut flowers (`sunflower_flowers`)

Severity rubric: **Critical**, **High**, **Medium**, **Low** as defined by the prompt. Every current finding is **source-verified** against the current tree; prior folder text is a `committed-artifact` (2026-11-28) used only to preserve IDs. No runtime probe was run.

## OS-01 — Cooler now exists, but no hard cooling gate at stem cut

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** The prompt's 'no cooler state' premise is resolved: `flower_cooler` is an `INFRASTRUCTURE_ASSET_KINDS` entry (infrastructure-assets.ts:137-152) with `flowerCoolingGate` (:305), `flowerCoolerCapacityGate` (:379) and `hold_flowers` action of `manage_storage` (storage.ts:1518,1537; handler :1043-1143). But `applyFlowerHarvestCompletion` (crop-completion.ts:1190-1417) mints the stem lot without a cooling call, and an unheld stem decays from `NO_COOLER_TEMPERATURE_C = 24` / `NO_COOLER_RH_PCT = 55` (flower-quality.ts:130-131). The gate exists after the cut, not immediately after it.

**Exact fix:** Return `COOLING_REQUIRED` with an enabling tool in `crop-completion.ts#applyFlowerHarvestCompletion` unless a persisted serviceable cooler is bound; keep the capacity gate on `hold_flowers`.

**Regression scenarios:**

- Positive: A cut booked into a 2 °C cooler keeps florist_a through the first night.
- Negative: A cut with no cooler booking is refused non-destructively and the stand remains available.

## OS-02 — Source identity and cut count differ from the prompt; absence premise resolved

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** Prompt says `sunflower_flowers` does not exist and uses the name 'Ornamental/sunflower cut flowers'. Current source has `CROP_IDS` (schemas.ts:60), `FLOWER_CROP_IDS` (:68) and catalog name 'Ornamental sunflowers (cut stems)' with 3 cut windows (Jul/Aug/Sep 5–25), 6.7/38 °C, 720 per-cut °C-days, 5,400 bunch/ac, 900¢/bunch, 18,000 seeds/ac, 0.86 stand (sunflower_flowers.json). The absence premise is historical.

**Exact fix:** Update the prompt identity table and remove the absence premise; keep the explicit non-alias checks.

**Regression scenarios:**

- Positive: `get_crop_guide` publishes the distinct id/name and three cut windows.
- Negative: A caller cannot relabel the ornamental crop as oilseed `sunflower` or a bushel lot.

## OS-03 — Per-bunch dried-flower line aliases exceed the stated no-processing scope

**Severity:** Low. **Evidence class:** source-verified.

**Evidence:** `value-added-processing.ts:155-182,218-219` accepts both flower ids as dried-flower line inputs and converts bunch counts via `flowerBunchesToPounds`. No oilseed bushel alias is involved (`SEED_BUSHEL_CROP` in seed-populations.ts:89-98 excludes both flower ids; `market-sale-paths.ts#bushelOnlyLotBlock` refuses bunches at bushel outlets). The prompt's 'no processing line' boundary does not match the catalog surface.

**Exact fix:** Clarify the prompt scope to permit the flower-only dried-bunch line, or gate those aliases behind an explicit enterprise if the persona must remain processing-free.

**Regression scenarios:**

- Positive: A flower bunch entering a dried-flower line converts through catalog net weight, never bushels.
- Negative: No oilseed test weight, 25¢/lb crush price or self-heating bin path is reachable from a `sunflower_flowers` lot.

## OS-04 — Persisted flower cut counter is not published in get_field_status

**Severity:** Medium. **Evidence class:** source-verified.

**Evidence:** `createFlowerCuttingState` persists `cutsThisYear` (flower-contract.ts:162-185) and the cut handler increments it (crop-completion.ts:1325-1356), but `get_field_status` publishes no flower-specific cut counter or GDD-to-next-cut (observability.ts:635,877 — `cutIndex` there belongs to the perennial/alfalfa branch). The prompt requires pollination status and bloom/cut readiness in observation.

**Exact fix:** Add a flower-specific slice to `tools/registry/observability.ts#get_field_status` (and matching `observe-views` output) publishing `cutsThisYear`, `expectedCutsPerYear`, GDD-to-next-cut, predicted bloom and pollination status with an enabling tool.

**Regression scenarios:**

- Positive: Field status shows cut 2/3, predicted bloom and a `harvest_field` enabling tool.
- Negative: Removing the persisted flowerCutting state makes the gate throw rather than silently allowing a fourth cut.

## Now-fixed items (removed from the current finding count)

- **Prompt premise resolved (source-verified):** `sunflower_flowers` exists as a distinct `CROP_IDS` entry (schemas.ts:60), `FLOWER_CROP_IDS` member (:68) and complete catalog row (sunflower_flowers.json). The former Critical/High absence findings are removed.
- No oilseed alias: `SEED_BUSHEL_CROP` (seed-populations.ts:89-98) excludes both flower ids; `market-sale-paths.ts#bushelOnlyLotBlock` refuses bunches at bushel outlets; `flower-contract.ts#isFlowerCropId` rejects oilseed `sunflower` — source-verified.
- Shared Sclerotinia rotation seam is wired: `ROTATION_PATHOGEN_HOST_GROUPS` groups `sunflower_flowers` with `sunflower` and `dry_bean` (crop-quality.ts:1298-1312) and `rotationPathogenPressure` consumes it — source-verified.
- Pollination response is a live quality mechanic: `bees.ts:535` maps `sunflower_flowers` to `fs25_boosted`; `canonicalPollinationFactor` reaches harvest value (crop-completion-harvest.ts:1004,1047) — source-verified.
- **Old OS-01 resolved:** `flower_cooler` asset kind, cooling/capacity gates and `hold_flowers` are live (infrastructure-assets.ts:137,305,379,423; storage.ts:1518,1537,1043-1143). Only the immediately-after-cut gate remains open (current OS-01).
