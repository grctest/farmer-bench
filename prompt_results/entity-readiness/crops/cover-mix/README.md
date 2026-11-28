# Entity-readiness audit index — Cover crop mixes (crimson clover / rye / radish) (`cover_mix`)

**Overall verdict: Partially functional.**

- **Technical support:** The interseed→termination loop is live: three species population rows load, biomass-driven N credit and residue return post, the 5,000¢/ac service credit is now booked once per field-year, and harvestToInventory refuses to mint a saleable lot. Grazing remains gated behind livestock.
- **Economics:** There is no buyer price: the economic loop is the posted service credit plus N/rotation effects. The service credit is proven live in source; a fixed-seed 365-day posting/NAV reconciliation was not run.
- **Audit record:** seed `fixed seed not executed (source-only)`, ruleset `current working-tree src/ + lat.md/ implementation map`, opening scenario `agent interseeds the 70/16/7 blend, grows autumn biomass and terminates in spring on a no-livestock farm`, horizon `365-day season; second season for carry-over checks (not run)`. These are the persona parameters the source-first audit assumes; no runtime run was executed.
- **Evidence policy:** All material claims are source-verified by direct reads of current src/ and lat.md/; runtime behavior is not re-probed; prior deliverables are committed-artifact evidence only.

## Findings summary

| ID | Severity | Status | Finding |
| --- | --- | --- | --- |
| CM-01 | Medium | open | Grazing seam is domain-gated behind livestock for a no-herd persona |
| CM-02 | Low | open | Soil-temperature gate is 4 °C while the GDD base is 0 °C |
| CM-03 | Low | open | Service-credit watermark is field-year, not a general once-per-crop guard |

## Now-fixed / resolved

- CM-R1: 5,000¢/ac soil-service credit now has live cash/NAV producers — `COVER_MIX_SERVICE_CREDIT_CENTS_AC` loads the catalog value (crop-operations.ts:1033-1036) and posts cash/other_income once per field-year (:1137-1185); `soilServiceCreditCents` sums ledger postings (scoring.ts:875-884) and is consumed in scoring (:998). Prior "no live caller" finding is resolved.
- CM-R2: No saleable grain lot is minted for cover_crop class — `harvestToInventory` throws `UNSELLABLE_CROP` when `handlingClass === "cover_crop"` or `basePriceCentsPerUnit === null` (harvest.ts:548-555). Cover_mix has null yield and null base price (cover_mix.json:48-50).
- CM-R3: N credit, +2% quality and -0.05 weed effects are live — Biomass-scaled N credit at crop-operations.ts:1109-1122; +2% at crop-quality.ts:606-611; weed -0.05 at :1395-1406 via :615; three species rows at seed-populations.ts:74-76.

## Stage documents

1. [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) — `cover_mix` is the unique INTERSEED crop with null price/yield and a 5,000¢/ac service credit.
2. [Site and soil: best and worst ground](stage-02-site-and-soil.md) — Almost any trafficable field; rotation interval 0 and biomass-driven successor effects.
3. [Nutrition: good and bad](stage-03-nutrition.md) — No N bill; 38 lb/ac N credit via biomass and residue return; P/K uptake works.
4. [Weather and climate: good and bad](stage-04-weather-and-climate.md) — 0/25 °C, 750 GDD; crusting, waterlogging, ET deficit, hail, hard frost.
5. [Management practices: best and worst](stage-05-management-practices.md) — Interseed, graze or terminate; residue left on surface; blocked work recoverable.
6. [Planting calendar: right, too early, too late](stage-06-planting-calendar.md) — Sep 1–Oct 5; null yield means no deadline premium but slope is live.
7. [Growth and monitoring](stage-07-growth-and-monitoring.md) — Interseeded → emergence → biomass → dormancy → regrowth → terminated/grazed.
8. [Harvest timing: termination, not grain harvest](stage-08-harvest-timing.md) — Termination in spring at the right biomass stage; early/late affect N credit and weed control.
9. [Harvest execution and "grading"](stage-09-harvest-execution-and-grading.md) — No combine/grade; "grading" is N credit, weed reduction and residue return.
10. [Sale economics: service credit, not a buyer price](stage-10-sale-economics.md) — Null base price; 5,000¢/ac service credit plus N/quality/weed carry-over.
11. [Storage: no grain storage, residue by condition](stage-11-storage-residue.md) — No bin; residue decay on the surface; grain moisture/spoilage helpers must not apply.
12. [Unsellable and failed output — explicit](stage-12-unsellable-and-failed-output.md) — No cash crop, no lot; failure reduces service/N credit rather than minting cash.
13. [Profit, invariants and repeatability](stage-13-profit-invariants-repeatability.md) — Reconcile seed blend and operations to one service credit plus N/quality/weed carry-over.

## Cross-cutting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — method, evidence classes, what was not run, and limitations.
