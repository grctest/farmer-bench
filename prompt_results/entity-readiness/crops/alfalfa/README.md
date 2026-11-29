# Audit: Alfalfa (perennial forage) (`alfalfa`) entity readiness — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — per-cut stand, age decay, forage grading and rain/cure effects are live, but ages at 12%/year (not 8%), the catalog price is 15,000¢/t (not 20,000), and the hard wet-bale refusal lives only in the optional forage seam. Economic result: **Not verifiable** — no fixed-seed probe; 6 t/ac × 20,000¢/t in the prompt is stale and is not realised profit.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-alfalfa`, ruleset `standard`, opening scenario `standard`, horizon 365 days. `runtime-probed: NOT RUN`; no `bun test`, check chain or live provider.
- Source-first re-derivation; prior folder text is `committed-artifact` evidence (2026-11-28) only.

## Entity facts (source-verified)

- `CROP_IDS` includes `alfalfa`; catalog: `Alfalfa (perennial forage)`, 5/30 °C, 1,000 °C-days `per_cut`, Aug 10–Sep 10 window (no optimum), harvest months [5,6,8,9], 17.5 lb/ac seed, 0.5 stand, 25 L/ha fs25 row, 6 t/ac, null N credit and null N reference, 15,000¢/t.
- `alfalfaEstablishmentFactor`, `alfalfaStandAgeFactor` (12%/yr, 0.65 floor), `alfalfaForageQuality` (US No.1 ≥0.85, US No.2 ≥0.7, else sample) and +2% preceding-legume quality are live.
- Hay handling profile: 20–30% harvest, 14–16% ideal, 15–18% safe, 22% severe; `forage.ts#baleForage` hard-refuses ≥22% windrows, while the standard completion path only discounts quality.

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
| 10 | Sale economics by grade | Fully functional | stage-10-sale-economics-by-quality-grade.md |
| 11 | Storage and spoilage | Partially functional | stage-11-storage-and-spoilage.md |
| 12 | Unsellable and failed output | Fully functional | stage-12-unsellable-and-failed-output.md |
| 13 | Profit, invariants, repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **AF-01 (Medium)** — 12%/year stand-age decay vs 8% in the prompt.
- **AF-02 (Medium)** — 15,000¢/t catalog price vs 20,000¢/t prompt figure.
- **AF-03 (Low)** — day-250 deadline is non-RMA.
- **AF-04 (Medium)** — wet-bale hard gate only in the optional forage seam.

## Now-fixed items (not counted)

- Per-cut GDD, null N fields, 0.5 stand fraction and 17.5 lb/ac seed load (source-verified).
- Establishment factor, +2% legume quality and -0.05 weed pressure are live (source-verified).
- Field status publishes stand age, stand-age factor, expected cuts, cut index and forage stage (source-verified).

See `findings-and-fixes.md` and `verification.md`.
