# Findings and fixes — Alfalfa (perennial forage) (`alfalfa`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### AF-01 — Stand-age decay is 12%/year in source, 8%/year in the prompt (Medium)

**Status:** open

**Evidence (source-verified):** `alfalfaStandAgeFactor` returns `clamp(1 - max(0, standAgeYears-1) * 0.12, 0.65, 1)` (crop-quality.ts:534-537). It is live via `alfalfaForageQuality` (:550) and the harvest overlay (:857-879), so the mechanic is wired but the published magnitude is not. Source-verified.

**Exact fix:** Change the multiplier in `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` from 0.12 to 0.08 to match the entity contract, or correct the prompt/lat to 12%; keep the 0.65 floor.

**Positive regression scenario:** Year 4 stand receives factor 0.76 under the 8% contract and grades down monotonically from year 1.

**Negative regression scenario:** A year-2 stand must not drop to 0.88 under the published contract; a regression test pins the chosen rate.

### AF-02 — Base price is 15,000¢/t in catalog, 20,000¢/t in the prompt (Medium)

**Status:** open

**Evidence (source-verified):** `alfalfa.json#base_price.amount_cents = 15000`, unit `t`, basis `spot_reference` (alfalfa.json:44-49). Sale paths read the catalog/market quote, not the prompt figure (market-sale-paths.ts:205-290). Source-verified stale prompt reference.

**Exact fix:** Update the individual-entity prompt reference to 15,000¢/t, or re-calibrate `src/farmbench/catalog/data/crops/alfalfa.json#base_price` if the prompt is the intended authority.

**Positive regression scenario:** A US No. 1 hay lot settles from the 15,000¢/t quote with grade and rain factors.

**Negative regression scenario:** A caller-supplied 20,000¢/t price argument is ignored and cannot lift cash.

### AF-03 — Published day-250 deadline is non-RMA; no alfalfa prevented-planting policy (Low)

**Status:** open

**Evidence (source-verified):** `NON_RMA_FINAL_PLANTING_DAYS.alfalfa = 250` (timing-curves.ts:915) merges to `FINAL_PLANTING_DAYS` (:931-940); `RMA_CROP_PROFILES` has only corn/corn_early/soybean (calibrated-finance.ts:135,148,161). The prompt calls it an RMA final planting day. Source-verified.

**Exact fix:** Document day 250 as advisory in the prompt, or add a calibrated alfalfa profile to `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`.

**Positive regression scenario:** A day-255 seeding takes the late establishment penalty without paying from a non-existent policy.

**Negative regression scenario:** A prevented-planting claim for alfalfa must not pay from an RMA profile that does not exist.

### AF-04 — Stand-age decay reaches the hay quality overlay but wet-baling combustion is advisory in the paths read (Medium)

**Status:** open

**Evidence (source-verified):** `harvestQualityOverlay` alfalfa branch uses `alfalfaForageQuality` with `standAgeYears = yearIndex - plantingYear + 1` and a `safe_storage_moisture_pct.max` fallback of 18 (crop-quality.ts:857-879). No hard wet-bale rejection code was found in the completion path read; the moisture excess reduces quality rather than blocking the lot.

**Exact fix:** In `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`, reject a hay lot whose persisted moisture exceeds the 22% severe band with `WET_BALING_REJECTED` and an `enablingTool` for conditioning, instead of only discounting quality.

**Positive regression scenario:** A 23%-moisture bale is refused non-destructively and the windrow remains for conditioning.

**Negative regression scenario:** A 15%-moisture bale settles normally and a caller label cannot lift it above its persisted grade.

## Resolved / now-fixed since the prior audit

- **AF-R1 — Per-cut GDD, null N fields and 0.5 stand fraction load** (source-verified): alfalfa.json:4-9 (5/30 °C, 1,000 per_cut), :11-35 (17.5 lb/ac, 0.5 stand, 25 L/ha), :40-44 (6 t/ac, null N credit), :84 (null N reference); CROP_IDS schemas.ts:57.
- **AF-R2 — Establishment and +2% preceding-legume quality are live** (source-verified): `alfalfaEstablishmentFactor` is called at crop-completion.ts:961; `refinedRotationQualityFactor` multiplies by 1.02 after soybean/alfalfa/cover_mix (crop-quality.ts:606-611); weed pressure -0.05 at :1406.

## Finding count

Open: **4**. Resolved/now-fixed: **2**.
