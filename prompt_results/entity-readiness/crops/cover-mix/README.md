# Cover-mix (`cover_mix`) entity-readiness audit

- **Entity:** `cover_mix` — "Cover crop mixes (crimson clover / rye / radish)" (`src/farmbench/catalog/data/crops/cover_mix.json`)
- **Prompt:** `prompts/plan-prompt/crops-15-cover-mix.md`
- **Target:** `prompt_results/entity-readiness/crops/cover-mix/` (this folder, replacing the earlier run)
- **Evidence base:** current `src/farmbench` tree read directly, plus `lat.md/*.md` as intent only. No runtime probe, no `bun test`, no full check chain, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Partial. Identity, catalog seeds, rotation carry, the intercropping/grazing/termination seams and the 5,000¢/ac service-credit posting exist, but the intended interseed path banks a flat N figure and never posts the service credit, the service credit is biomass-independent, zoned termination posts neither, and the forage seam can mint a saleable `hay` lot from an unsellable-by-design crop.
- **Economic result:** Not established. There is no sale revenue by design; the economics are the service credit + N credit + rotation carry into the following crop. No fixed-seed 365-day run was performed, so the net effect on the following crop is unverified. Source-derived arithmetic shows the intended loop is currently dominated by a terminate-immediately exploit (full credit, zero fallback seed cost).
- **Runtime:** `not re-probed` everywhere.
- **Seed / ruleset / scenario / horizon:** none executed; the persona is recorded as a plan only in `verification.md`.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Partially functional | catalog row + seeds ✓; only `interseed_allowed` crop ✓; `cover_crop` zero-day handling ✓ |
| 2 | Site and soil | Partially functional | rotation interval 0 ✓, +2% ✓, −0.05 weed ✓; carry is flat, not biomass-attributable |
| 3 | Nutrition | Partially functional | 38 lb/ac N credit biomass-scaled on `terminate_cover` ✓; flat 43 kg/ha on `terminate_intercrop` |
| 4 | Weather and climate | Partially functional | GDD 0/25 °C, 750 °C-days ✓; soil gate 4 °C vs 0 °C base |
| 5 | Management practices | Partially functional | three seams are real handlers ✓; `plant_intercrop` grants full biomass at planting |
| 6 | Planting calendar | Partially functional | Sep 1 – Oct 5 ✓, final-planting day 278 ✓; yield factors inert for null yield |
| 7 | Growth and monitoring | Partially functional | stage/GDD helpers advance a `cover_mix` stand ✓; interseed biomass static |
| 8 | Harvest timing (termination) | Partially functional | window published; not enforced; service credit biomass-independent |
| 9 | Harvest execution and "grading" | **Critical gap** | `harvestToInventory` guarded ✓; forage mints hay; zoned path posts nothing |
| 10 | Sale economics | Partially functional | service credit posts once on the unzoned path; no sale by design except hay |
| 11 | Storage / residue | Partially functional | no grain bin by design ✓; hay lot enters forage storage; residue fate unwired |
| 12 | Unsellable and failed output | Partially functional | refusals/invariants ✓; failure does not reduce the headline credit; hay bypass |
| 13 | Profit, invariants, repeatability | Not verifiable | no runtime |

## Findings summary

| Severity | Count |
|----------|-------|
| Critical | 1 |
| High | 3 |
| Medium | 6 |
| Low | 2 |

1. **CM-01 (Critical)** — A `cover_mix` stand can be mowed, baled and sold as `hay` through the forage seam, contradicting unsellable-by-design and allowing a double benefit with the service credit. `src/farmbench/engine/forage.ts#FORAGE_CROPS` / `#baleForage`; `src/farmbench/tools/registry/markets.ts` `sell_forage`.
2. **CM-02 (High)** — `terminate_intercrop` banks a flat 43 kg/ha N and never posts the 5,000¢/ac service credit; only `terminate_cover` on a `cropStand` does. `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES` / `#terminateIntercrop`; `src/farmbench/engine/crop-operations.ts#applyCoverTermination`.
3. **CM-03 (High)** — The service credit is posted in full regardless of biomass, stand age or failure, so terminate-at-emergence mints 5,000¢/ac. `src/farmbench/engine/crop-operations.ts#applyCoverTermination`.
4. **CM-04 (High)** — Zoned `terminate_cover` posts no service credit and no soil N; the N lookup is keyed to planting year and misses across the year boundary. `src/farmbench/engine/crop-zone-commit.ts`; `src/farmbench/engine/crop-zones.ts#terminateZoneCover`; `src/farmbench/engine/crop-operations.ts#zonedCoverTerminationNitrogenKgHa`.
5. **CM-05 (Medium)** — `plant_intercrop` sets `forageKgHa` to the full 6,178 kg/ha at planting, so the credit is not attributable to grown biomass. `src/farmbench/engine/intercropping.ts#plantIntercrop`.
6. **CM-06 (Medium)** — `serviceCreditPostedYearIndex` is written and displayed but never read by the posting guard, which uses the field-history row. `src/farmbench/engine/crop-operations.ts#applyCoverTermination`; `src/farmbench/tools/registry/observability.ts`.
7. **CM-07 (Medium)** — `graze_cover_crop` requires a herd, so the no-herd benchmark persona cannot use the grazing alternative. `src/farmbench/tools/registry/intercropping.ts`; `src/farmbench/engine/intercropping.ts#grazeCoverCrop`.
8. **CM-08 (Medium)** — Planting charges zero seed expense when no seed inventory exists, because the provisional fallback is yield × price × 10% and both are null. `src/farmbench/tools/registry-work-order-planting.ts`; `src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents`.
9. **CM-11 (Medium)** — The rotation +2% / weed −0.05 carry is keyed to the history crop id (flat), not to biomass grown. `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor` / `#rotationWeedPressure`.
10. **CM-12 (Medium)** — Residue-fate helpers (returned vs removed) exist but no tool threads `ResidueFate`, so removed residue cannot forfeit the credit. `src/farmbench/engine/soil.ts#residueFateCreditForBiomass`; `src/farmbench/engine/crop-operations.ts#applyCoverTermination`.
11. **CM-09 (Low)** — `cover_mix` soil-temperature gate is 4 °C, not the 0 °C GDD base. `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`.
12. **CM-10 (Low)** — The spring termination window is a duplicated literal and is not enforced by the terminate tool. `src/farmbench/tools/registry/observability.ts`; `src/farmbench/engine/observe-views.ts`; `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`.

See `findings-and-fixes.md` for exact fixes and regression scenarios, and `verification.md` for method and unverified claims.
