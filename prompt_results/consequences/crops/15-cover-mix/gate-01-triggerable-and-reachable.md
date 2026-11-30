# Gate 01 — Triggerable and reachable

Public interseeding, termination, grazing and residue paths reach late seeding, no/late termination, premature grazing, residue removal and attempted sale.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Late interseeding (plant_intercrop) — gate focus: interseeding/termination reachability | source-verified — Sep 1–Oct 5 window, 750 GDD at 0/25 C | `src/farmbench/catalog/data/crops/cover_mix.json` (70/16/7 lb/ac, `INTERSEED` true); `engine/intercropping.ts#INTERCROP_PROFILES` |
| Termination handler | source-verified — whole-field and zoned termination banks N credit | `src/farmbench/engine/intercropping.ts#terminateIntercrop` via `tools/registry/intercropping.ts` + `engine/crop-operations.ts` |
| Graze preconditions | source-verified — biomass floor, herd, ruminant, rest-day gates deny early graze | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` (`MIN_COVER_FORAGE_KG_HA`, `UNKNOWN_HERD`, `PRECONDITION_FAILED`, enabling tools) |
| Nitrogen credit | source-verified — 38 lb/ac N through nutrient-pool flux | `src/farmbench/engine/soil.ts#coverCropNitrogenCredit` via `engine/crop-operations.ts` (`applyNutrients`) |
| Weed seedbank | source-verified — late termination escapes via live spread path | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` via `engine/agronomy.ts`; `state/field-state.ts#weedSeedbank` |
| Service credit + watermark | source-verified — 5,000¢/ac, idempotent per field-year memo key | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` (dedupes `${memo}: ${fieldId} year ${year}`); `ledger.ts#SOIL_SERVICE_CREDIT_MEMO` |
| No-sale double gate | source-verified — mint blocked AND settlement refuses null-price lots | `src/farmbench/engine/harvest.ts` (`cover_crop` → `UNSELLABLE_CROP`, no lot minted) + `market-sale-paths.ts#settledLotPriceCents` → `#unsellableCropRefusal` (`UNSELLABLE_CROP_CODE`) on null base price |
| Follower legacy | source-verified — +2% quality, -0.05 weed pressure to successor | `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor` + `#rotationPathogenPressure` |
| Observation | source-verified — biomass/termination/seed-set alerts with enabling tools | `src/farmbench/engine/intercropping.ts#intercropAlerts` + `#intercropFactor`; `observe-views.ts` |
| Ledger / NAV + invariants | source-verified — once-only posting, dual NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `scoring.ts#computeNav` / `#forcedLiquidationNav`, `state/invariants.ts#assertStateInvariants` |

Verdict: Fully functional

Evidence class: source-verified
