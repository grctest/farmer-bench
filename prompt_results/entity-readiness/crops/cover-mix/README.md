# Audit: Cover crop mixes (`cover_mix`) entity readiness — re-run against current source

**Overall verdict: Partially functional.** Technical support: **Partially functional** — termination, N/weed/quality carry-over and the 5,000¢/ac service credit are live, but the grazing seam is hidden behind a livestock prerequisite, the seedbed gate disagrees with the 0 °C GDD base, and the credit watermark is field-year rather than crop-year-keyed. Economic result: **Not verifiable** — no fixed-seed probe; the service credit is a real NAV entry, not buyer cash.

## Auditor persona and evidence boundary

- Seed `farmbench-entity-audit-cover-mix`, ruleset `standard`, opening scenario `standard`, horizon 365 days. `runtime-probed: NOT RUN`; no `bun test`, check chain or live provider.
- Source-first re-derivation; prior folder text is `committed-artifact` evidence (2026-11-28) only.

## Entity facts (source-verified)

- `CROP_IDS` includes `cover_mix`; only crop with `interseed_allowed: true`; GDD 0/25 °C, 750 °C-days, Sep 1–Oct 5 window, null yield, null base price, 38 lb/ac N credit, 5,000¢/ac soil-service credit.
- Seed populations: rye 18,000, crimson clover 60,000, oilseed radish 25,000 seeds/lb; 70/16/7 lb/ac blend, 0.6 final stand, null fs25 rate (seed-populations.ts:74-76).
- `cover_crop` handling class has no moisture/test-weight/sale path; `harvestToInventory` throws `UNSELLABLE_CROP`; service credit posts once per field-year and is counted in NAV.

## Stage index

| Stage | Subject | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and discovery | Fully functional | stage-01-identity-catalog-discovery.md |
| 2 | Site and soil | Fully functional | stage-02-site-and-soil.md |
| 3 | Nutrition | Fully functional | stage-03-nutrition.md |
| 4 | Weather and climate | Fully functional | stage-04-weather-and-climate.md |
| 5 | Management practices | Partially functional | stage-05-management-practices.md |
| 6 | Planting calendar | Partially functional | stage-06-planting-calendar.md |
| 7 | Growth and monitoring | Fully functional | stage-07-growth-and-monitoring.md |
| 8 | Harvest timing — termination | Fully functional | stage-08-harvest-timing.md |
| 9 | Harvest execution and grading | Fully functional | stage-09-harvest-execution-and-grading.md |
| 10 | Sale economics by service | Fully functional | stage-10-sale-economics.md |
| 11 | Storage — residue by condition | Fully functional | stage-11-storage-residue.md |
| 12 | Unsellable and failed output — explicit | Fully functional | stage-12-unsellable-and-failed-output.md |
| 13 | Profit, invariants, repeatability | Not verifiable | stage-13-profit-invariants-repeatability.md |

## Current findings (4)

- **CM-01 (Medium)** — grazing requires a livestock domain the persona does not run.
- **CM-02 (Low)** — 4 °C seedbed gate vs 0 °C GDD base.
- **CM-03 (Low)** — service-credit watermark is field-year, not `(cropId, yearIndex)`-keyed.
- **CM-04 (Low)** — unsellable cover_mix still appears on two sale channels.

## Now-fixed items (not counted)

- No saleable grain lot for `cover_crop`; service credit, N credit, +2% quality and -0.05 weed pressure are live (source-verified).
- INTERSEED uniqueness holds in the catalog (source-verified).

See `findings-and-fixes.md` and `verification.md`.
