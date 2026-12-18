# Stage 3 — Storage composition: does `mycotoxinRiskIndex` combine moisture, temperature and hours into a bounded index from state?

**Question (prompt §3.3):** does `mycotoxinRiskIndex` combine moisture, temperature and hours into
a bounded index from state, with field DON composing into one grade?

**Verdict: WORKS (source-verified).**

## What works

- `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts:1330-1374`) is bounded to `[0,100]`:
  `index = clamp(wetness × warmth × storageHours × coefficient, 0, 100)` where
  `wetness = max(0, moisture − 14)` and `warmth = max(0, grainTemperatureC − 10)`. It validates
  inputs (`assertPercentage`, temperature ∈ [−40,70], finite non-negative hours).
- The **single composition authority** is explicit: the function ends with
  `return donAdjustedMycotoxinRisk(index, context?.donRiskPct)` (`:1370-1373`).
  `donAdjustedMycotoxinRisk` (`crop-quality.ts:1915-1927`) returns
  `clamp(max(baseRiskIndex, fieldRiskPct), 0, 100)`, so a cool dry bin cannot hide field DON and
  a clean field cannot inflate a warm storage index. This matches
  `lat.md/precision-agronomy.md#Pest pressure` and `lat.md/crop-operations.md#Hauling and storage`.
- Catalog-awareness: `mycotoxinRiskContextForLot` (`drying.ts:1272-1292`) resolves the
  grain-handling profile by `grainHandlingCropIdFor` (corn_early → corn, `:424`) and carries
  `equilibriumMoisturePct` (from aeration) and `donRiskPct`. `mycotoxinCoefficientForProfile`
  (`:1301-1321`) derives the mould coefficient from `safe_storage_moisture_pct.max` and
  `test_weight_lb_per_bu.max`, clamped to `[0.9,1.25]×[1,1.6]`; corn resolves to exactly the
  legacy `MYCOTOXIN_RISK_COEFFICIENT = 0.02`, while lighter grains (e.g. oats) are higher.
  Equilibrium moisture can only lower realized moisture (`:1347-1354`).
- State-driven clocks: `advanceWetHoldingClocks` (`storage-logistics.ts:796-846`) increments
  `wetHoldingHours`; `applyCoStoredRiskIndexesNight` (`drying.ts:1607`, wired at
  `market-system.ts:755`) stamps each lot's bounded co-stored mate indexes nightly;
  `ownMycotoxinRiskIndexForCoStorage` (`drying.ts:1561-1575`) derives each lot's own index from the
  same persisted moisture, bin temperature, wet hours and DON that the sale gate reads.
  `coStoredMycotoxinRisk` (`drying.ts:1541-1552`) adds a capped contagion share (25 % of the
  wettest mate, cap 25 points) — moving the wet lot out for
  `CO_STORAGE_ISOLATION_COST_CENTS` removes it.
- Aeration/dried resolution: `aeratedMoisturePct` (`drying.ts:1209`) and `clearWetClockIfDry`
  (`:435`) give the agent a real cool-dry action path; drying conserves dry matter and clears the
  wet clock only at a published safe-moisture ceiling.

## What is weak (findings F4, F5; not broken)

- **F4 (Low):** the gate is a hard step — `risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD (50)` →
  `sample` (`drying.ts:1472`), with no graduated dockage band below the threshold. A lot scoring
  49 is priced as top grade.
- **F5 (Low):** `MYCOTOXIN_RISK_COEFFICIENT = 0.02` (`drying.ts:1236`), the 14 % moisture base and
  10 °C warmth base (`:1355-1356`) are not registered in `PROVISIONAL_REGISTER`
  (`catalog/provisional.ts`) and have no calibration band (`validity/calibration.ts`) — the
  mechanics are deterministic but their calibration is unattested.

## How to fix

- F4: introduce a single published risk→dockage band (e.g. linear haircut from 30→50) inside
  `settlementGradeCapForLot` / `effectiveGradeForLot` so the index degrades price continuously,
  keeping one authority.
- F5: register the coefficient and bases as provisional estimates with source rows and a
  `CALIBRATION_BANDS` entry.

**Intent cited:** `lat.md/crop-operations.md#Hauling and storage`,
`lat.md/precision-agronomy.md#Pest pressure`, `lat.md/environmental-systems.md#Environmental
readiness integration`. **Evidence:** source-verified; no runtime probe.
