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

---

## SOR-02 – No-catalog market fallback prices sorghum at 500¢/bu, not the catalog 450¢/bu

- **Severity:** Low
- **Location:** `src/farmbench/engine/markets.ts:313-317` (`DEFAULT_PRICE_PROFILES.sorghum.basePriceCents = 500`); compare `catalog/data/crops/sorghum.json:64-68` (450) and `markets.ts:233` (corn literal 500)
- **Claim vs current source:** Live runs seed market state from the catalog (`engine/scenario.ts:638-644,776`), so a normal run prices sorghum at 450. But `DEFAULT_PRICE_PROFILES` is the fallback for no-catalog and tool-fallback call paths, and there sorghum inherits the same 500 literal as corn.
- **Why it matters:** In a fallback path sorghum would be priced as corn, contradicting the "450 distinct from corn" intent. Low because the live path is correct.
- **Exact fix:** Add `sorghum` to `BASE_PRICES_CENTS` (450) and derive the profile from it, or set `DEFAULT_PRICE_PROFILES.sorghum.basePriceCents = 450`.
- **Positive regression scenario:** `createMarketState()` with no catalog yields `marketPrice(state, 'sorghum') === 450`.
- **Negative regression scenario:** Ensure corn still resolves to 500 so the fix does not collapse the two crops' literals together.

---

## SOR-03 – Dead planting-time rotation-quality helper

- **Severity:** Low
- **Location:** `src/farmbench/engine/field-history.ts:644` (`plantingRotationQuality`), `:669` (`withPlantingHistoryQuality`)
- **Claim vs current source:** These helpers compute an initial stand quality from rotation, but `grep` finds no caller outside `field-history.ts`. The live rotation quality is `refinedRotationQualityFactor` (`crop-quality.ts:640`) plus `zonedRotationPenaltyFactor` (`field-history.ts:538`) applied in `agronomy.ts:2031-2045`.
- **Why it matters:** Dead code can mislead a reader into thinking planting-time quality is wired separately; capability is nevertheless covered by the live path.
- **Exact fix:** Remove the two helpers and the unused `initialQuality` field, or wire them where intended and delete the duplicate agronomy path.
- **Positive regression scenario:** Rotation quality still changes a stand's management quality factor after planting (covered by the agronomy path).
- **Negative regression scenario:** Removing them must not change any persisted field state; a snapshot of `FieldState` before/after should be identical.

---

## Not re-reported (resolved, no regression)

- `MULCH_BONUS_CROPS` includes sorghum and is consumed at harvest (`timing-curves.ts:1145`).
- Grain handling resolves to sorghum's own profile rather than a missing-profile default (`grain-handling.json:115-129`).
- Caller-controlled sale pricing is fixed by `settledLotPriceCents` (`market-sale-paths.ts:474`).
