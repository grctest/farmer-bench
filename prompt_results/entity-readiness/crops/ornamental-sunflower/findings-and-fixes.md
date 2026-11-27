# Findings and fixes — Ornamental sunflower (sunflower_flowers)

Severity scale: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift).

## OS-01 — Prompt premise 'sunflower_flowers does not exist' is stale (High)

**Evidence:** `catalog/schemas.ts:43-61` includes `sunflower_flowers` at :60; `FLOWER_CROP_IDS` at :68; `catalog/data/crops/sunflower_flowers.json` is complete; `catalog/crops.ts#assertFlowerCropContract:140-177` validates it; `engine/crop-completion.ts#applyFlowerHarvestCompletion:1250-1430` settles its cuts. The prompt's Critical-absence instruction is historical, not source-verified.

**Exact fix:** Update `prompts/plan-prompt/crops-17-ornamental-sunflower.md` to audit the implemented crop and to keep the alias-non-regression checks as verification targets instead of absence claims.

**Positive regression scenario:** An auditor resolves `sunflower_flowers` via `findCropDefinition` and sees a distinct row with bunch units.

**Negative regression scenario:** Removing the JSON row must fail `loadCropCatalog` (17-item schema minimum and flower contract).

## OS-02 — Shared Sclerotinia rotation group omits the ornamental id (High)

**Evidence:** `engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1298-1312` maps `sunflower` and `dry_bean` to 'sclerotinia' but has no `sunflower_flowers` entry, so `rotationPathogenPressure` treats the ornamental crop as same-crop-only. The prompt explicitly requires the shared disease seam with oilseed sunflower/dry bean. Source-verified absence of a map entry; no alias into grain logic was found (which is correct).

**Exact fix:** Add `sunflower_flowers: 'sclerotinia'` to `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` and keep `SEED_BUSHEL_CROP`, elevator test-weight and oilseed programme tables unchanged so the bunch identity remains separate.

**Positive regression scenario:** Planting sunflower_flowers after oilseed sunflower or dry bean raises `rotationPathogenPressure` and lowers successor quality.

**Negative regression scenario:** Planting after corn must not raise Sclerotinia pressure; a bushel/test-weight field must never appear on a sunflower_flowers lot.

## OS-03 — No cooler asset or bunch-capacity gate; stem decay is lot-local (Medium)

**Evidence:** `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:134-147` has no cooler kind; nightly flower decay is lot-local (`crop-quality.ts#advanceStoredCropQuality:1019-1079`) with persisted holding temperature/RH. Pollination IS live (`agronomy.ts:899-909` canonicalPollinationFactor at flowering; `bees.ts:529-530` fs25_boosted sensitivity), so the advertised pollination response is not merely a notice.

**Exact fix:** Add a `flower_cooler` kind to `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` and a `FLOWER_SALE_UNIT`-keyed capacity gate in `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, called from `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`.

**Positive regression scenario:** An over-capacity warm-cooler lot is refused with an enabling tool and remains uncut; a paid hive lifts bloom/stem quality and grade.

**Negative regression scenario:** A warm-held stem lot still downgrades a/b/c/cull and settles less; no oilseed self-heating code path engages.
