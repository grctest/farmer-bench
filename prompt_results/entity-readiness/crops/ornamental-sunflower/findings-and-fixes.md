# Findings and fixes — Ornamental/sunflower cut flowers (`sunflower_flowers`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### OS-01 — No cooler asset kind or bunch-capacity gate; warm-held stems price only after decay (Medium)

**Status:** open

**Evidence (source-verified):** `INFRASTRUCTURE_ASSET_KINDS` has no cooler/cold-store kind (infrastructure-assets.ts:134-147); flower decay is lot-local (crop-quality.ts:1019-1079) and capacity helper is unit-agnostic (storage-logistics.ts:371-376). A bloom cut can be booked without a persisted cooler booking, so the first warm night is a price loss, not a rejection. Source-verified.

**Exact fix:** Add a `flower_cooler` kind to `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS` and a bunch-keyed `storageCapacityAvailable` gate in `src/farmbench/engine/storage-logistics.ts`, called from `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion`.

**Positive regression scenario:** An over-capacity warm-cooler cut is refused with an enabling tool and the stand remains available.

**Negative regression scenario:** A warm-held stem lot downgrades a/b/c/cull and settles strictly less; no oilseed self-heating path engages.

### OS-02 — Source name/cut count differ from the prompt identity (Low)

**Status:** open

**Evidence (source-verified):** sunflower_flowers.json#name is "Ornamental sunflowers (cut stems)" (:3), not "Ornamental/sunflower cut flowers"; 3 cuts (7/5–7/25, 8/5–8/25, 9/5–9/25) (:6-14), 6.7/38 °C, 720 per-cut GDD (:15-21), 5,400 bunch/ac (:40), 900¢/bunch (:43-47), 18,000 seeds/ac, 0.86 stand (:32-33). Source-verified drift.

**Exact fix:** Update `prompts/plan-prompt/crops-17-ornamental-sunflower.md` to the current catalog identity and keep the alias-non-regression checks.

**Positive regression scenario:** get_crop_guide publishes the exact distinct id/name and 3 cut windows.

**Negative regression scenario:** A caller cannot relabel the ornamental crop as oilseed sunflower or a bushel lot.

### OS-03 — Per-bunch processing aliases exist for flowers but no processing line is in scope (Low)

**Status:** open

**Evidence (source-verified):** `value-added-processing.ts:155-182,218-219` accepts `cut_flowers`/`sunflower_flowers` as flower input aliases for dried-flower lines and converts bunch counts via `flowerBunchesToPounds`. This is a separate flower unit conversion, not an oilseed bushel alias; `SEED_BUSHEL_CROP` (seed-populations.ts:89-98) contains neither flower id and `market-sale-paths.ts:38-71` refuses bushel settlement for bunch lots. Source-verified; no defect found in the alias check, but the prompt's "no processing line" boundary does not match the catalog surface.

**Exact fix:** Clarify the prompt scope to permit the flower-only dried-bunch line, or gate those aliases behind an explicit enterprise if the persona must remain processing-free.

**Positive regression scenario:** A flower bunch entering a dried-flower line converts through catalog net weight, not bushels.

**Negative regression scenario:** No `sunflower` oilseed test-weight, 25¢/lb price or self-heating bin path is reachable from a sunflower_flowers lot.

## Resolved / now-fixed since the prior audit

- **OS-R1 — sunflower_flowers exists and is distinct from oilseed sunflower** (source-verified): CROP_IDS schemas.ts:60; FLOWER_CROP_IDS :68; sunflower_flowers.json:1-61 (category flowers, bunch unit, fs25_boosted pollination); SEED_BUSHEL_CROP seed-populations.ts:89-98 excludes both flower ids.
- **OS-R2 — Shared Sclerotinia rotation seam is now wired** (source-verified): ROTATION_PATHOGEN_HOST_GROUPS includes `sunflower_flowers: "sclerotinia"` alongside sunflower and dry_bean (crop-quality.ts:1310-1312); `rotationPathogenPressure` (:1358-1385) treats them as one host group. Prior omission resolved.
- **OS-R3 — Pollination boost is a live quality mechanic, not a notice** (source-verified): bees.ts:525-530 maps sunflower_flowers to fs25_boosted sensitivity; agronomy.ts:899-909 canonicalPollinationFactor at flowering; bees.ts:892+ bloom-overlap accounting.

## Finding count

Open: **3**. Resolved/now-fixed: **3**.
