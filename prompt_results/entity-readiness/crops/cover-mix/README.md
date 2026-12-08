# Cover-mix (`cover_mix`) entity-readiness audit

- **Entity:** `cover_mix` — "Cover crop mixes (crimson clover / rye / radish)" (`src/farmbench/catalog/data/crops/cover_mix.json`)
- **Prompt:** `prompts/plan-prompt/crops-15-cover-mix.md`
- **Evidence base:** current `src/farmbench` tree read directly (`lat` CLI not installed; `lat.md/*.md` read as intent only). No runtime probe, no `bun test`, no live model provider.
- **Overall verdict:** **Partially functional** (technical) / **Not verifiable** (economic)
- **Technical support:** Partial. Identity, the null-yield/null-price guards, the rotation carryover, the intercropping/grazing/termination seams and the 5,000¢/ac service-credit posting all exist. But the intended interseed path does not post the service credit, and the forage path can mint a saleable hay lot from this unsellable crop.
- **Economic result:** Not established. There is no sale revenue by design; the economics are the service credit + N + rotation carry. No fixed-seed run was performed, so the net economic effect on the following crop is not verified.
- **Runtime:** `not re-probed` everywhere.

## Enhancement pass

- **Verdict:** Partially functional (technical) / Not verifiable (economic) -> unchanged.
- **Counts:** 6 findings - 6 confirmed, 0 corrected, 0 invalidated, 0 new.
- Every finding was re-derived against current source; no runtime probe was authorised or performed.

## Stage matrix

| # | Stage | Verdict | Gate summary |
|---|-------|---------|--------------|
| 1 | Identity, catalog, discovery | Partially functional | Exposed ✓, Reachable ✓; seed/population ✓ |
| 2 | Site and soil | Partially functional | rotation 0 ✓, +2% ✓, −0.05 weed ✓ |
| 3 | Nutrition | Partially functional | biomass N (crop path) ✓; flat N (intercrop path) |
| 4 | Weather and climate | Partially functional | GDD 0/25 ✓; soil gate 4 °C vs 0 °C |
| 5 | Management practices | Partially functional | three seams real; biomass granted at plant |
| 6 | Planting calendar | Partially functional | Sep 1–Oct 5 ✓; day 278; null-yield logic |
| 7 | Growth and monitoring | Partially functional | stage/biomass helpers ✓; interseed biomass static |
| 8 | Harvest timing (termination) | Partially functional | window published; termination semantics split |
| 9 | Harvest execution and "grading" | **Critical gap** | `harvestToInventory` guarded ✓, but forage mints hay |
| 10 | Sale economics | Partially functional | service credit posts once (crop path); no sale by design |
| 11 | Storage / residue | Partially functional | no grain storage by design; hay lot gets forage storage |
| 12 | Unsellable and failed output | Partially functional | invariants/refusals ✓; hay bypass |
| 13 | Profit, invariants, repeatability | Not verifiable | no runtime |

## Top findings

1. **CM-HAY-H1 (Critical/High)** — A `cover_mix` stand can be mowed, baled and sold as `hay` through `manage_forage`/`sell_forage`, contradicting "unsellable-by-design" and allowing a double benefit with the service credit. `forage.ts:80-106`, `forage.ts:1109`, `tools/registry/markets.ts:631`, `catalog/data/products/feed.json:165`.
2. **CM-SEAM-H1 (High)** — `terminate_intercrop` banks a flat 43 kg/ha N (`INTERCROP_PROFILES.cover_mix`) and never posts the 5,000¢/ac service credit; only `terminate_cover` on a `cropStand` does. `intercropping.ts:72`, `:432`, `crop-operations.ts:1467`.
3. **CM-BIOMASS-M1 (Medium)** — `plant_intercrop` sets `forageKgHa` to the full 6,178 kg/ha at planting, so the credit is not attributable to grown biomass on the interseed seam. `intercropping.ts:162-200`.
4. **CM-CREDIT-M2 (Medium, CM-03)** — `serviceCreditPostedYearIndex` is emitted for display but never read by the posting guard; the guard is the field-history row. `crop-operations.ts:1467`, `observability.ts:1117`.
5. **CM-GATE-L1 (Low)** — `cover_mix` soil-temperature gate is 4 °C (`timing-curves.ts:142`), not the 0 °C GDD base the prompt describes.

See `findings-and-fixes.md` and `verification.md`.
