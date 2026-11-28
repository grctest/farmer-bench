# Findings and fixes — Cover crop mixes (crimson clover / rye / radish) (`cover_mix`)

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash, money mint); **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap); **Medium** (partial mechanic, hidden state, material agent friction); **Low** (localized schema/document/helper drift).

Every finding below was re-derived from the **current working-tree source** by direct reads. Prior audit text in this folder was treated as a dated committed artifact only, never as proof of current status. No runtime probe was run (no operator authorization for a dispatcher/model probe); no source, test, catalog, config, prompt or `lat.md/` file was modified.

## Open findings

### CM-01 — Grazing seam is domain-gated behind livestock for a no-herd persona (Medium)

**Status:** open

**Evidence (source-verified):** `graze_cover_crop` sets `available: (state) => state.livestock.length > 0` and `prerequisite: "livestock"` (intercropping.ts:53-54), while `terminate_intercrop` remains available (:89-121). The persona explicitly does not run livestock. Source-verified.

**Exact fix:** Add a custom-grazing contractor capacity input to `src/farmbench/tools/registry/intercropping.ts#graze_cover_crop` so a no-herd farm can book grazing, or document termination as the only persona seam.

**Positive regression scenario:** A no-livestock farm books a hired grazer and still receives manure/biomass effects.

**Negative regression scenario:** A no-livestock invocation of graze_cover_crop still returns the prerequisite/enabling-tool failure without mutating state.

### CM-02 — Soil-temperature gate is 4 °C while the GDD base is 0 °C (Low)

**Status:** open

**Evidence (source-verified):** catalog cover_mix publishes `gdd.base_c = 0` (cover_mix.json:4-9) but `PLANTING_SLOPES.cover_mix.minSoilTempC = 4` (timing-curves.ts:134-141). Both are live but the prompt says the establishment gate is 0 °C. Source-verified drift.

**Exact fix:** Correct the prompt to state a 0 °C GDD base and 4 °C seedbed gate, or align `PLANTING_SLOPES.cover_mix.minSoilTempC` to 0 if the GDD base is intended as the gate.

**Positive regression scenario:** Planting on a 3 °C seedbed is refused while GDD still accrues above 0 °C.

**Negative regression scenario:** Changing the gate must not alter the null-price/no-yield economics.

### CM-03 — Service-credit watermark is field-year, not a general once-per-crop guard (Low)

**Status:** open

**Evidence (source-verified):** The 5,000¢/ac posting is guarded by `field.serviceCreditPostedYearIndex !== completedClock.yearIndex` (crop-operations.ts:1140-1185); `withFieldHistory` at :1117 is not the deduped helper. A replayed termination in a later year for the same stand could post a second credit. Source-verified structural risk (no runtime replay probe).

**Exact fix:** Route cover-mix termination through `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` and key the service-credit watermark to the same `(cropId, yearIndex, fieldId)` pair in `src/farmbench/engine/crop-operations.ts#applyCoverTermination`.

**Positive regression scenario:** Two termination completions in one field-year leave one history row and one 5,000¢/ac posting.

**Negative regression scenario:** A genuine new-season cover_mix still posts exactly one credit and is visible in `soilServiceCreditCents`.

## Resolved / now-fixed since the prior audit

- **CM-R1 — 5,000¢/ac soil-service credit now has live cash/NAV producers** (source-verified): `COVER_MIX_SERVICE_CREDIT_CENTS_AC` loads the catalog value (crop-operations.ts:1033-1036) and posts cash/other_income once per field-year (:1137-1185); `soilServiceCreditCents` sums ledger postings (scoring.ts:875-884) and is consumed in scoring (:998). Prior "no live caller" finding is resolved.
- **CM-R2 — No saleable grain lot is minted for cover_crop class** (source-verified): `harvestToInventory` throws `UNSELLABLE_CROP` when `handlingClass === "cover_crop"` or `basePriceCentsPerUnit === null` (harvest.ts:548-555). Cover_mix has null yield and null base price (cover_mix.json:48-50).
- **CM-R3 — N credit, +2% quality and -0.05 weed effects are live** (source-verified): Biomass-scaled N credit at crop-operations.ts:1109-1122; +2% at crop-quality.ts:606-611; weed -0.05 at :1395-1406 via :615; three species rows at seed-populations.ts:74-76.

## Finding count

Open: **3**. Resolved/now-fixed: **3**.
