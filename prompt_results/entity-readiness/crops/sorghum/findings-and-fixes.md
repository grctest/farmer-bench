# Findings and fixes – sorghum

No Critical, High or Medium code defect was found in the sorghum loop. The items below are Low-severity drift or dead-code observations. The prompt's "Current implementation notes" record no open sorghum-specific finding, and current source is consistent with that.

---

## SOR-01 – Prompt premise drift: sorghum has an explicit water-stress Ky entry

- **Severity:** Low (documentation/prompt drift)
- **Location:** `src/farmbench/engine/yield.ts:195-217` (`WATER_STRESS_KY.sorghum = { overall: 0.65 }`), `yield.ts:233` (`waterStressCropIdFor`), `yield.ts:275-278` (`waterStressStageFor`)
- **Claim vs current source:** The prompt says sorghum has **no** `WATER_STRESS_KY` entry and relies on a generic fallback whose curve must be checked. Current source has an explicit entry, and `lat.md/crops.md:47` documents "sorghum uses Ky 0.65". There is no generic fallback in play.
- **Why it matters:** An auditor trusting the prompt could waste effort hunting a fallback and might mis-state the drought hedge. The implemented behaviour is correct and better than described.
- **Exact fix:** No code change. Correct the prompt/plan text to state the explicit Ky entry.
- **Positive regression scenario:** `WATER_STRESS_KY.sorghum.overall === 0.65` and `waterStressStageFor('sorghum', 'flowering') === 'overall'`; a 50% ET deficit cuts sorghum yield less than corn.
- **Negative regression scenario:** If someone "fixes" a supposed missing entry by adding a stage key like `flowering: 1.5`, the drought hedge would silently invert; a test should assert sorghum Ky stays `< corn.overall` at every stage.
- **Re-verified (enhancement pass):** `WATER_STRESS_KY.sorghum` is `{ overall: 0.65 }` (`yield.ts:207`), `waterStressCropIdFor('sorghum')` returns `sorghum` (`:233`), and `waterStressStageFor` returns `overall` (`:275-278`) (source-verified). The proposed fix (prompt text only) is valid.

---

## SOR-02 – No-catalog market fallback prices sorghum at 500¢/bu, not the catalog 450¢/bu

- **Severity:** Low
- **Location:** `src/farmbench/engine/markets.ts:313-317` (`DEFAULT_PRICE_PROFILES.sorghum.basePriceCents = 500`); compare `catalog/data/crops/sorghum.json:64-68` (450) and `markets.ts:233` (corn literal 500)
- **Claim vs current source:** Live runs seed market state from the catalog (`engine/scenario.ts:638-644,776`), so a normal run prices sorghum at 450. But `DEFAULT_PRICE_PROFILES` is the fallback for no-catalog and tool-fallback call paths, and there sorghum inherits the same 500 literal as corn.
- **Why it matters:** In a fallback path sorghum would be priced as corn, contradicting the "450 distinct from corn" intent. Low because the live path is correct.
- **Exact fix:** Add `sorghum` to `BASE_PRICES_CENTS` (450) and derive the profile from it, or set `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents = 450`.
- **Positive regression scenario:** `createMarketState()` with no catalog yields `marketPrice(state, 'sorghum') === 450`.
- **Negative regression scenario:** Ensure corn still resolves to 500 so the fix does not collapse the two crops' literals together.
- **Re-verified (enhancement pass):** `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents` is still the literal 500 (`markets.ts:313-317`) and `BASE_PRICES_CENTS` (`:232-238`) still has no `sorghum` key, while `sorghum.json:64-68` publishes 450 (source-verified). Fix valid.

---

## SOR-03 – Dead planting-time rotation-quality helper

- **Severity:** Low
- **Location:** `src/farmbench/engine/field-history.ts:644` (`plantingRotationQuality`), `:669` (`withPlantingHistoryQuality`)
- **Claim vs current source:** These helpers compute an initial stand quality from rotation, but `grep` finds no caller outside `field-history.ts`. The live rotation quality is `refinedRotationQualityFactor` (`crop-quality.ts:640`) plus `zonedRotationPenaltyFactor` (`field-history.ts:538`) applied in `agronomy.ts:2031-2045`.
- **Why it matters:** Dead code can mislead a reader into thinking planting-time quality is wired separately; capability is nevertheless covered by the live path.
- **Exact fix:** Remove the two helpers and the unused `initialQuality` field, or wire them where intended and delete the duplicate agronomy path.
- **Positive regression scenario:** Rotation quality still changes a stand's management quality factor after planting (covered by the agronomy path).
- **Negative regression scenario:** Removing them must not change any persisted field state; a snapshot of `FieldState` before/after should be identical.
- **Re-verified (enhancement pass):** `plantingRotationQuality` (`field-history.ts:644`) and `withPlantingHistoryQuality` (`:669`) are referenced only by each other (`:680`); no production caller exists (source-verified). Fix valid.

---

## New findings (enhancement pass)

### NEW-01 - Zoned sorghum harvest bypasses the sorghum settlement (moisture discount, shatter, combine loss, nutrient export)

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:488-512` (zone harvest passes no moisture, combine settings or nutrient settlement); `src/farmbench/engine/crop-zones.ts:189` (`ZONE_SAFE_MOISTURE_PCT = 15.5`), `:1092` (`moisture = input.moisturePct ?? null`), `:1116-1126` (generic grain grade ladder and 0.12 sample dock), `:1132-1155` (`harvestToInventory` only).
- **Claim vs current source:** `harvestZone` grades every non-flower crop with `harvestGrade(moisture ?? 13.5, testWeight)` and a 15.5% "high moisture" cutoff, then values the lot from the zone reference price. It never runs the sorghum whole-field settlement: `estimateFieldHarvestMoisturePct`/`moistureCoupledHarvestLossPct`, the soybean-style shatter curve (`shatterLossFactor`), `combineLossFromSettings`, `settleCropNutrientsAtHarvest`, or the 18% severe gate / 13-13.5% safe band from sorghum's grain-handling profile. Zone stands also advance GDD-only (`agronomy.ts:2099-2113`, `crop-zones.ts:653-693`).
- **Why it matters:** the opening scenario is zoned (`scenario.ts:726-744`), so the default path skips most of the sorghum harvest economics the audit certifies. The 15.5% zone cutoff is also stricter than sorghum's published 18% severe gate yet ignores the 13% ideal, so grades do not match either authority.
- **Exact fix:** delegate zone D/E commits to the whole-field settlement for the zone's acres (moisture, shatter, combine loss, nutrients, crop profile gates), or remove zones from the default opening if the whole-field path is authoritative. This is the same root cause as `SBA-01` and NEW-01 in the potato and pumpkin reports - fix the shared helper once.
- **Positive regression:** a sorghum zone harvested at 20% moisture stores `moisturePct: 20`, gets a wet-holding clock and a high-moisture/sample grade, and debits exported N/P/K.
- **Negative regression:** a 13% zone harvest grades like the whole-field path, and a corn zone harvest is unchanged.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| SOR-01 | Confirmed (`yield.ts:207`, `:233`, `:275-278`) |
| SOR-02 | Confirmed (`markets.ts:313-317` vs `sorghum.json:64-68`) |
| SOR-03 | Confirmed (`field-history.ts:644`, `:669`; no caller) |
| NEW-01 | New: zoned sorghum harvest bypasses moisture/shatter/combine/nutrient settlement |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. No finding was superseded. All dispositions are source-verified; no runtime probe was authorized.

---

## Not re-reported (resolved, no regression)

- `MULCH_BONUS_CROPS` includes sorghum and is consumed at harvest (`timing-curves.ts:1145`).
- Grain handling resolves to sorghum's own profile rather than a missing-profile default (`grain-handling.json:115-129`).
- Caller-controlled sale pricing is fixed by `settledLotPriceCents` (`market-sale-paths.ts:474`).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
