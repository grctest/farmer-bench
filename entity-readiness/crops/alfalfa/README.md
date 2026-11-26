# FarmBench entity audit — `alfalfa` ("Alfalfa (perennial forage)")

Standalone, source-first audit of one entity against `plan-prompt/crops-14-alfalfa.md`.

## Persona and evidence scope

- Fixed seed: `1` (recorded for any future probe; **no dispatcher probe was run**).
- Ruleset: `standard`; opening scenario: shipped default opening from `createRun`; horizon: one 365-day season / 4 phases / 1460 ticks, with year-2 and year-3 traces read from source for the perennial stand.
- Evidence classes used: **source-verified** (current `src/` read for this audit) and **committed-artifact** (current `lat.md/`, root `README.md`, `CHANGELOG.md` read as design intent). **runtime-probed**: none. **historical** prior audits were not consulted for status.
- Runtime behavior is **not re-probed**; no claim of runtime success is made. A source-only audit can and does establish dead gates and arithmetic impossibilities.

## Verdicts

- Overall: **Partially functional**
- Technical support: **Partially functional** — catalog identity, catalog-backed planting, per-cut stand creation, four-cut settlement, forage grade, and graded `sell_spot`/`settle_elevator` cash paths are wired; the hay-moisture gate, wet-baling combustion gate, rain-to-grade gate, spoil-to-price path, crop-guide publication and stand-age observability are not.
- Economic viability: **Not verifiable** from source alone and **not demonstrated** — the published 20,000¢/t reference is not the payable spot quote (15,000¢/t), no fixed-seed alfalfa-year NAV is committed, and two parallel, unconnected harvest loops make crop-level margin unmeasurable.

## Findings

Critical 0 · High 6 · Medium 6 · Low 2. See `findings-and-fixes.md` for IDs, exact fixes and regression scenarios.

| ID | Severity | One-line finding |
|----|----------|------------------|
| ALF-01 | High | Hay handling profile is excluded from `estimateHarvestMoisture`, so all harvest/field-moisture gates are null on the crop path |
| ALF-02 | High | Wet baling ≥22% is a salvage sale, not a hard rejection; no combustion gate exists |
| ALF-03 | High | Two unconnected alfalfa loops (`harvest_crop` graded-t lot vs `manage_forage` hay-kg lot) |
| ALF-04 | High | `sell_forage` bypasses grade discounts and spoilage-to-price entirely |
| ALF-05 | High | Null alfalfa N credit/reference are not honored; engine debits a full N bill |
| ALF-06 | High | Rain damage never reaches `alfalfaForageQuality` grade at settlement |
| ALF-07 | Medium | `get_crop_guide` publishes a generic grain bulletin, not alfalfa's window/GDD/cuts/seed/N fields |
| ALF-08 | Medium | Stored-crop quality skips crop-harvest alfalfa lots and over-shrinks forage hay lots |
| ALF-09 | Medium | Stand age and per-cut state are not published to `get_field_status` |
| ALF-10 | Medium | The 0.65 stand-age floor is unreachable before stand expiry at year 4 |
| ALF-11 | Medium | `CONTRACT_FALLBACK_FACTOR = 0.8` is unreachable for an unsold alfalfa lot |
| ALF-12 | Medium | Phenology uses a generic grain stage ladder; no bud/bloom/dormancy or per-cut staging |
| ALF-13 | Low | No alfalfa entry in `SPECIALTY_PROGRAMME_TERMS` despite `SPECIALTY_CROP_IDS` membership |
| ALF-14 | Low | Catalog 20,000¢/t reference is not the payable spot quote (15,000¢/t) |

## Stage documents

| Stage | File | Gate bottom line |
|-------|------|------------------|
| 1 | `stage-01-identity-catalog-discovery.md` | Catalog resolvable; guide publication partial |
| 2 | `stage-02-site-and-soil.md` | Soil/rotation/bonus live; best/worst ground advisory in guide |
| 3 | `stage-03-nutrition.md` | P/K live; N bill invented |
| 4 | `stage-04-weather-and-climate.md` | GDD/heat/drought live; rain-to-cure notice-only on crop path |
| 5 | `stage-05-management-practices.md` | Planting/harvest interventions live; cutter scoping and wet-bale gate weak |
| 6 | `stage-06-planting-calendar.md` | Window, 5 °C gate, day-250 deadline live; replant path partial |
| 7 | `stage-07-growth-and-monitoring.md` | Stand advances; stand age/stages not observable |
| 8 | `stage-08-harvest-timing.md` | Delay and stand age price quality; moisture forecast gate dead |
| 9 | `stage-09-harvest-execution-and-grading.md` | Grades persist; no forage-cutter scope enforcement on `harvest_field` |
| 10 | `stage-10-sale-economics-by-grade.md` | `sell_spot` pays grade; `sell_forage` bypasses it |
| 11 | `stage-11-storage-and-spoilage.md` | Forage seam has a moisture clock; spoil-to-price absent |
| 12 | `stage-12-unsellable-and-failed-output.md` | No hard no-sale gate; 0.8 fallback unreachable |
| 13 | `stage-13-profit-invariants-repeatability.md` | Persistence/invariants hold; profitability not verifiable |

`findings-and-fixes.md` · `verification.md`
