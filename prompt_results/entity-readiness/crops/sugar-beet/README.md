# Audit: Sugar beets (`sugar_beet`) entity readiness — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — coop contract, clamp storage and grade/regrade paths are wired, but the 0.75–1.2 value factor cannot lift cash above the graded quote, two cited storability symbols are private, and day 130 is a non-RMA extension date. Economic result: **Not verifiable** — no fixed-seed probe; 35 t/ac × 4,800¢/t is a paper gross.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-sugar-beet`, ruleset `standard`, opening scenario `standard`, horizon 365 days. `runtime-probed: NOT RUN`; no `bun test`, check chain or live provider.
- Source-first re-derivation; prior folder text is `committed-artifact` evidence (2026-11-28) only.

## Entity facts (source-verified)

- `CROP_IDS` includes `sugar_beet`; 4.4/30 °C, 1,550 °C-days, Mar 25–Apr 30 (opt Apr 1–20), Sep 20–Nov 15 harvest, 35 t/ac, 4,800¢/t coop contract, 150 lb N/ac, 55,000 seeds/ac, 0.65 stand, 34 L/ha fs25 row, `root_crop` flag.
- Root handling profile: 75% moisture, 240–720 h holding (20-day clamp window), frost-protection notes, no test weight.
- `sugarBeetQuality` grades sugar 11–21%/tare 4–20% into US No.1/No.2/sample with 0.75–1.2 value factor; `rootHoldingWindowStatus`, `rootHoldingAlerts`, `advanceStoredCropQuality` and `applyRootFrostExposure` are live; `beet_defoliator_lifter` is crop-scoped; next-season plow required.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices | Fully functional | stage-05-management-practices.md |
| 6 | Planting calendar | Partially functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and quality grading | Fully functional | stage-09-harvest-execution-and-quality-grading.md |
| 10 | Sale economics by quality grade | Partially functional | stage-10-sale-economics-by-quality-grade.md |
| 11 | Storage and spoilage | Fully functional | stage-11-storage-and-spoilage.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-and-failed-output.md |
| 13 | Profit, invariants, repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **SB-01 (High)** — value-factor upside is capped at the graded coop quote.
- **SB-02 (Medium)** — cited storability symbols are private; public wrapper exists (partially resolved).
- **SB-03 (Low)** — silent 14-day clamp fallback for a root row without holding hours.
- **SB-04 (Low)** — day-130 deadline is non-RMA.

## Now-fixed items (not counted)

- Catalog identity, seed/stand, 1,550 GDD, coop contract and contract fallback are live (source-verified).
- Clamp holding clock, frost exposure and nightly spoilage/regrade persist (source-verified).

See `findings-and-fixes.md` and `verification.md`.
