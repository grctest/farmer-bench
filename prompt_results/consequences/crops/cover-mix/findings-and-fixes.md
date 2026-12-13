# Findings and fixes — cover mix

Run identity: seed 1, standard, 365-day horizon (730 for year-boundary claims). Runtime **not re-probed**; all findings are **source-verified**.

## Resolved since prior audit

| Prior id | Status | Implementing symbol / evidence |
|---|---|---|
| C-01 intercrop termination posts no service credit | **Still open** (now CM-03) | `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:432-480`) still has no ledger posting; the only service posting is `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts:1518-1555`). |
| C-02 residue-fate N path advisory only | **Still open** (now CM-07) | `residueFate` is a parameter of `applyCoverTermination`/`applyFieldOperationCompletion` (`crop-operations.ts:1442`, `:1591`) but no registry tool or work-order schema supplies it; `soil.ts:955-966` still documents the helper as advisory. |
| NEW-01 zoned termination posts no service credit | **Still open** (now CM-03) | `terminateZoneCover` (`src/farmbench/engine/crop-zones.ts:997-1019`) writes only a zone history row; `applyCoverTermination` posts the credit only when the field-level stand is `cover_mix` (`isCoverMix`, `crop-operations.ts:1448-1450`, `:1513`). |

No prior finding is resolved by current source.

## Open findings (severity-ranked)

### CM-01 — Intercrop termination banks a flat N credit regardless of biomass (High)
- **Evidence class:** source-verified.
- **Location:** `terminateIntercrop` (`src/farmbench/engine/intercropping.ts:455-465`) banks `INTERCROP_PROFILES.cover_mix.nitrogenCreditKgHa` (43 kg/ha) with no biomass factor, while the whole-field path scales by `biomassFraction` (`src/farmbench/engine/crop-operations.ts:1462-1472`).
- **Caller chain:** `plant_intercrop` → `plantIntercrop` (`intercropping.ts:162`) → `terminate_intercrop` → `terminateIntercrop` (`:432`) → `applyNutrients`.
- **Persisted before/after:** before: `field.forageKgHa` (possibly 0–6178 after grazing or poor establishment), `field.soil.nitrogenKgHa = N0`; after: `field.soil.nitrogenKgHa = N0 + 43`, `residueKgHa += 0.6 × forage`, `intercrop.terminatedYearIndex`.
- **Ledger/NAV effect:** no ledger line; soil N raises the follower's `nitrogenStressFactor` and therefore crop value/NAV indirectly.
- **Why it matters:** N1 (late/poor seedbed) and N2 (no termination into spring) are rewarded identically to a full canopy; the ecological service is not proportional to the service delivered.
- **Exact fix:** pass `field.forageKgHa` through `coverMixGddFraction`-style scaling, e.g. `nitrogenKgHa = 43 * min(1, forageKgHa / COVER_MIX_FULL_BIOMASS_KG_HA)`, mirroring `crop-operations.ts:1462-1472`; keep a documented floor only if the catalog is re-provenanced.
- **Positive regression:** interseed at full biomass, terminate → 43 kg/ha N. **Negative regression:** graze to 800 kg/ha then terminate → N credit ≤ 43 × (800/6178) ≈ 5.6 kg/ha, not 43.

### CM-02 — Graze-then-terminate double-banks feed, manure N and the full cover N credit (High)
- **Evidence class:** source-verified.
- **Location:** `grazeCoverCrop` adds `feedReserveValueCents`, herd `manureKg` and `soil N += manureKgHa × 0.02` (`src/farmbench/engine/intercropping.ts:365-409`); `terminateIntercrop` then adds the full 43 kg/ha (`:459`) even though `forageKgHa` was consumed.
- **Caller chain:** `graze_cover_crop` → `grazeCoverCrop`; later `terminate_intercrop` → `terminateIntercrop`.
- **Persisted before/after:** before: forage F, herd feed reserve R, soil N N0; after graze: forage F−C, R+feed, N0+manure×0.02; after terminate: N0+manure×0.02+43.
- **Ledger/NAV effect:** grazing cost `consumedKgHa × 0.4` labour cents; feed value and N raise NAV.
- **Why it matters:** the grazing failure row expects premature grazing to forfeit the N credit without biomass; the live guard only blocks grazing *below* the floor, and grazing *above* it does not reduce the termination credit.
- **Exact fix:** scale the termination credit by remaining `forageKgHa` (see CM-01) so grazed biomass cannot be banked twice; alternatively subtract `record.forageConsumedKgHa` from a banked-biomass accumulator.
- **Positive regression:** graze 30 % of biomass, terminate → N credit ≈ 70 % of full. **Negative regression:** terminate without grazing → unchanged 43 kg/ha.

### CM-03 — Service credit is missing on intercrop and zoned termination paths (High)
- **Evidence class:** source-verified.
- **Location:** `terminateIntercrop` (`intercropping.ts:432-480`) and `terminateZoneCover` (`crop-zones.ts:997-1019`) post no `other_income`; only `applyCoverTermination` does, gated on a field-level `cover_mix` stand (`crop-operations.ts:1513-1555`).
- **Caller chain:** `terminate_intercrop` → `terminateIntercrop`; zone commit → `terminateZoneCover`; whole-field `terminate_cover` → `applyFieldOperationCompletion` → `applyCoverTermination`.
- **Persisted before/after:** no `serviceCreditPostedYearIndex`, no ledger posting on the first two paths.
- **Ledger/NAV effect:** 5,000¢/ac `other_income` is absent; `soilServiceCreditCents` reads only posted memos (`scoring.ts:1187`).
- **Why it matters:** `cover_mix` is the only `interseed_allowed` crop and is seeded through `plant_intercrop`; the headline ecological credit is forfeited on that path, and on zoned fields in standard mode.
- **Exact fix:** extract `postCoverServiceCreditOnce(field, yearIndex, clock)` keyed by the `(cover_mix, yearIndex)` history watermark and call it from all three termination paths.
- **Positive regression:** interseed → terminate → exactly one 5,000¢/ac posting and one history row. **Negative regression:** second termination in the same field-year posts nothing; a non-cover termination posts nothing.

### CM-04 — No planting-window or seedbed gate on the intercrop path (Medium)
- **Evidence class:** source-verified.
- **Location:** `plantIntercrop` (`intercropping.ts:162-213`) checks only field existence, fish pond, duplicate seam, profile and cash; it never reads `clock.day` against the catalog window (Sep 1–Oct 5) or soil temperature. The whole-field path emits only the advisory `outside_catalog_window` warning (`src/farmbench/tools/work-order-planning.ts:265-287`).
- **Persisted before/after:** identical seam and 6178 kg/ha forage for a December plant and a September plant.
- **Ledger/NAV effect:** identical seed debit and identical termination credit.
- **Exact fix:** reuse `plantingWindowsForCrop`/`withinPlantingWindow` in `plantIntercrop` and either reject outside the window or apply `PLANTING_SLOPES.cover_mix` to the forage/N credit.
- **Positive regression:** Sep 15 plant → accepted with full credit. **Negative regression:** Dec 1 plant → rejected or credited at the slope-reduced factor.

### CM-05 — Late termination and seed set never raise the weed seedbank (Medium)
- **Evidence class:** source-verified.
- **Location:** `advanceWeedSeedbank` (`src/farmbench/engine/soil.ts:1249-1265`) supports `escaped`, but no cover caller passes `escaped: true`; the only cover-linked seedbank write is `×0.85` on whole-field termination (`crop-operations.ts:1502-1507`).
- **Persisted before/after:** `field.weedSeedbank` unchanged by late termination; `terminateIntercrop` does not touch it at all.
- **Ledger/NAV effect:** none directly; follower `rotationWeedPressure` never sees the escape.
- **Exact fix:** in `terminateIntercrop` and `applyCoverTermination`, derive `escaped` from termination day/GDD after the seed-set stage and call `advanceWeedSeedbank({ current, escaped, controlled: true, coverCrop: true, days })`.
- **Positive regression:** terminate before seed set → seedbank suppressed. **Negative regression:** terminate after seed set → seedbank increases and the follower's weed-pressure benefit is reduced.

### CM-06 — Observation lacks termination deadline, seed-set and frost alerts (Medium)
- **Evidence class:** source-verified.
- **Location:** `intercropAlerts` (`intercropping.ts:515-568`) emits only a `low` "still standing" alert plus graze-floor/no-herd `medium` alerts.
- **Exact fix:** add alerts keyed to the catalog harvest/spring window and to a seed-set GDD stage, with `enablingTool: 'terminate_intercrop'` and rising severity; include the cover hardiness (`-8 °C`) frost warning.
- **Positive regression:** stand past the window → `high` seed-set alert with ids. **Negative regression:** fresh stand → no false alert.

### CM-07 — Residue-removal fate is not reachable from any public tool (Low)
- **Evidence class:** source-verified.
- **Location:** `residueFate` parameter (`crop-operations.ts:1442`, `:1591`); `residueFateCreditForBiomass` (`soil.ts:985`).
- **Exact fix:** expose an optional `residueFate` on `terminate_crop`/`terminate_intercrop` schemas and thread it through the work-order effect data and `terminateZoneCover`.
- **Positive regression:** `residueFate: 'removed'` → N 0 and seedbank factor 1.0. **Negative regression:** omitted → legacy credit and 0.85 factor bit-identical.

## Non-findings (verified correct)

- Null-price no-sale guard: `harvestToInventory` refuses `cover_crop`/null price (`harvest.ts:813`).
- Once-per-field-year service watermark on the whole-field path and memo-key dedupe in `soilServiceCreditCents`.
- Follower `×1.02` rotation quality and `-0.05` weed pressure from `cover_mix`.
- Premature grazing below the 800 kg/ha floor is refused with no N credit.
