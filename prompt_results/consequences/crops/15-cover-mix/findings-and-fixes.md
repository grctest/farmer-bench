# Findings and fixes — cover mix

Run identity: seed 1, `standard`, `full` observability, 365-day horizon (730 for year-boundary claims). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

| Prior id (historical `cover-mix/`) | Status | Implementing symbol / evidence |
|---|---|---|
| C-01 intercrop termination posts no service credit | Still open (now CM-03) | `terminateIntercrop` (`src/farmbench/engine/intercropping.ts`) still posts no ledger entry; only `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts`) posts |
| C-02 residue-fate N path advisory only | Still open (now CM-07) | `residueFate` is a parameter of `applyCoverTermination`/`applyFieldOperationCompletion` but no tool or work-order schema supplies it |
| NEW-01 zoned termination posts no service credit | Still open (caveat; realism-only) | `terminateZoneCover` (`src/farmbench/engine/crop-zones.ts`) writes only a zone history row |

No prior finding is resolved by current source.

## Open findings (severity-ranked)

### CM-01 — Intercrop termination banks a flat N credit regardless of biomass (High)
- **Evidence class:** source-verified.
- **Location:** `terminateIntercrop` (`src/farmbench/engine/intercropping.ts`) banks `INTERCROP_PROFILES.cover_mix.nitrogenCreditKgHa` (43 kg/ha) with no biomass factor, while `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts`) scales by `biomassFraction`.
- **Caller chain:** `plant_intercrop` → `plantIntercrop` → `terminate_intercrop` → `terminateIntercrop` → `applyNutrients`.
- **Persisted before/after:** before `forageKgHa` F, soil N N0; after N0 + 43, `residueKgHa += 0.6 × F`, `terminatedYearIndex` set.
- **Ledger/NAV effect:** no ledger line; soil N raises follower `nitrogenStressFactor` and NAV indirectly.
- **Why it matters:** N1 (late/poor seedbed) and N2 (no termination) are rewarded the same as a full canopy.
- **Exact fix:** pass `field.forageKgHa` through the catalog-derived fraction, e.g. `nitrogenKgHa = 43 × min(1, forageKgHa / COVER_MIX_FULL_BIOMASS_KG_HA)`, mirroring `applyCoverTermination`.
- **Positive regression:** full biomass terminate → 43 kg/ha. **Negative regression:** graze to 800 kg/ha then terminate → ≈5.6 kg/ha, not 43.

### CM-02 — Graze-then-terminate double-banks feed, manure and full N; repeated cycles are unwatermarked and free (High)
- **Evidence class:** source-verified.
- **Location:** `grazeCoverCrop` adds feed value, herd manure and soil N; `terminateIntercrop` then adds the full 43 kg/ha and charges no labour (`costCents: 0`). `plantIntercrop` allows a new seam after termination, with only the 30-day `INTERCROP_MIN_TERMINATION_AGE_DAYS` gate.
- **Caller chain:** `graze_cover_crop` → `grazeCoverCrop`; `terminate_intercrop` → `terminateIntercrop`; `plant_intercrop` again.
- **Persisted before/after:** forage F → F−C; herd feed reserve and manure up; soil N up by both manure N and 43.
- **Ledger/NAV effect:** grazing labour debit only; feed value and N raise NAV; no per-field-year cap.
- **Exact fix:** scale the termination credit by remaining biomass (CM-01) and add a `(cover_mix, yearIndex)` watermark to `terminateIntercrop` that allows one banked credit per field-year; charge the termination work order's labour.
- **Positive regression:** graze 30% then terminate → ≈70% N. **Negative regression:** second terminate in the same year → 0 N.

### CM-03 — Service credit missing on the intercrop path (High)
- **Evidence class:** source-verified.
- **Location:** `terminateIntercrop` posts no `other_income`; only `applyCoverTermination` posts `SOIL_SERVICE_CREDIT_MEMO`.
- **Caller chain:** `terminate_intercrop` → `terminateIntercrop`; `soilServiceCreditCents` reads only posted memos.
- **Persisted before/after:** no `serviceCreditPostedYearIndex`, no ledger posting.
- **Ledger/NAV effect:** 5,000¢/ac absent.
- **Why it matters:** `cover_mix` is the only `interseed_allowed` crop and is seeded through `plant_intercrop`; the headline ecological credit is forfeited on that path.
- **Exact fix:** extract `postCoverServiceCreditOnce(field, yearIndex, clock)` keyed by the `(cover_mix, yearIndex)` history watermark and call it from both termination paths.
- **Positive regression:** interseed → terminate → exactly one posting. **Negative regression:** second termination same field-year → none.

### CM-04 — No planting-window, soil-temperature or seedbed gate on the intercrop path (Medium)
- **Evidence class:** source-verified.
- **Location:** `plantIntercrop` checks only field existence, fish pond, duplicate seam, profile and cash; it never reads the Sep 1–Oct 5 catalog window, `PLANTING_SLOPES.cover_mix` (`minSoilTempC: 4`) or seedbed quality.
- **Persisted before/after:** identical seam and forage for a December and a September plant.
- **Exact fix:** reuse `withinPlantingWindow`/`soilTemperatureGate` in `plantIntercrop` and reject or discount outside the window.
- **Positive regression:** Sep 15 → full. **Negative regression:** Dec 1 → rejected or slope-reduced.

### CM-05 — No seed-set weed escape; seedbank rises generically while any stand stands (Medium)
- **Evidence class:** source-verified.
- **Location:** `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts`) supports `escaped`; the only caller for fields is `agronomy.ts`, where `escaped` is `cropStand !== undefined && !weedControl && stage !== 'failed'` for **any** crop. Termination only multiplies by 0.85.
- **Persisted before/after:** late termination does not change `weedSeedbank`; standing cover grows it at `+0.01/day` net; intercrop termination never touches it.
- **Exact fix:** derive `escaped` from cover GDD/seed-set stage at termination and call `advanceWeedSeedbank({ current, escaped, controlled: true, coverCrop: true, days })`.
- **Positive regression:** terminate before seed set → suppressed. **Negative regression:** after seed set → increased bank and reduced follower benefit.

### CM-06 — Observation lacks seed-set, frost and deadline escalation; enabling tool mislabelled (Medium)
- **Evidence class:** source-verified.
- **Location:** `intercropAlerts` emits only a `low` "still standing" alert plus graze-floor/no-herd `medium` alerts. For a whole-field cover stand it names `terminate_intercrop`, which returns `ENABLING_TOOL_REQUIRED` pointing at `terminate_crop`. Cover hardiness is −8 °C (`crop-kill-gates.ts#hardinessThresholdC`).
- **Exact fix:** add alerts keyed to the spring window (`observe-views.ts` termination window day 60–151) and a seed-set stage, raise severity over time, include the frost threshold, and use `terminate_crop` for whole-field stands.
- **Positive regression:** past-window stand → `high` alert with ids and correct tool. **Negative regression:** fresh stand → no alert.

### CM-07 — Residue-removal fate is not reachable from any public tool (Low)
- **Evidence class:** source-verified.
- **Location:** `residueFate` parameter (`crop-operations.ts#applyFieldOperationCompletion`); `residueFateCreditForBiomass` (`soil.ts`). No registry tool or work-order effect data supplies it.
- **Exact fix:** expose an optional `residueFate` on the terminate tools and thread it through the work-order effect data.
- **Positive regression:** `removed` → N 0, seedbank factor 1.0. **Negative regression:** omitted → legacy 0.85 factor.

### CM-08 — `terminate_intercrop` bound-order branch always fails (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/tools/registry/intercropping.ts` (tool 153): when no live seam exists but a bound `terminate_cover` order is found, it calls `terminateIntercrop`, which returns `UNKNOWN_FIELD` because `field.intercrop` is undefined.
- **Exact fix:** return an informative `WORK_ORDER_PENDING` result (or let the scheduler complete the order) instead of calling the engine.
- **Positive regression:** bound order → clear pending message. **Negative regression:** live seam → unchanged termination.

## Non-findings (verified correct)

- Null-price no-sale guard: `settledLotPriceCents` refuses a null base price with zero payable (`src/farmbench/engine/market-sale-paths.ts`).
- Whole-field service posting is once per field-year and deduped by memo key in `soilServiceCreditCents`.
- Follower `×1.02` rotation quality and −0.05 weed pressure from `cover_mix`.
- Premature grazing below the 800 kg/ha floor is refused with no N credit.
- Unterminated stand, seedbank and history survive the year boundary (no silent reset in `clock.ts`).
