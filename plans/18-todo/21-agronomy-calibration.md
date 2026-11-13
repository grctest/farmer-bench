# 21 — Agronomy Calibration + Remaining Wiring

Merged best-concept items: M5-01/02/03, M5-04, M5-05, M5-06, M5-07, M5-08, M5-10, M5-17 remainder, M5-18, M5-19 remainder, M7-19 aeration follow-up.
Lane: coding. Review-gated calibration values live in [10](10-external-review-queue.md) — this chunk does the engineering; reviewers bless the numbers.

## Owned files (exclusive)

`engine/agronomy.ts`, `phenology.ts`, `soil*.ts`, `nutrient-*.ts`, `yield.ts`, `pests.ts`, `application-constraints.ts`,
`harvest-moisture.ts`, `weather.ts`, `crop-completion.ts`, `timing-curves*`, `catalog/data/crops/*`, `grain-handling.json`.
Tests owned: `*agro*`, `*soil*`, `*weather*`, `*pheno*`, `*yield*`, `*gdd*`, `*maturity*`, `*nutrient*`, `*manure*`, `*pest*`, `*label*`, `*moisture*`, `*timing*`, `*vernal*`, `*photoperiod*`.

## Tasks

### G. Calendar-basis conversion bug (CONFIRMED systematic offset — top priority, do first)
`plantingDateYieldFactor` / `finalPlantingCoverage` tables (`PLANTING_SLOPES`, final dates) are authored as
Jan-based day-of-year (corn optimal 121 = May 1; winter wheat 274 = Oct 1), but every caller passes March-based
run days (`completedClock.day` in crop-completion.ts:445/454; `input.day` in crop-zones.ts:380; 1 = Mar 1).
`assertDayOfYear` accepts 1–365 either way, and the metamorphic oracle pins `corn,121 = optimum`, so the bug is
silent: on May 1 (run day 62) corn takes a ~59-day × loss-rate spurious penalty, and early/late sides can flip.
Fix: convert run_day → Jan-based day-of-year at the call sites (tables stay Jan-based — extension-date convention),
via core/calendar. Check `PLANTER_DEPTH`/other tables for the same confusion while there. Impact: yields + insurance
coverage shift → update affected agronomy/harvest/scripted tests intentionally; golden/scripted hashes may move —
coordinate refresh via 26's procedure. NOTE: `get_nutrient_advice` text saying manure/OM/legume credits "are not
applied" is still ACCURATE (tool computes but does not feed them into the band — engine math accepts them);
the wiring is task B below, not a text fix. Size S–M for the fix; test/golden fallout extra.

### A. Per-crop golden phenology curves (M5-06 acceptance — the actual gate)
1. Reconcile maturity-target °C-day scale vs packet ranges (catalog `to_maturity_c_days` vs `new_info.md` packet; record decision + provenance).
2. Build per-crop golden curves + a typical-weather maturity-in-window sweep for all 15 crops (currently missing — the reason M5-06 stays Partial).
3. Calibrate winter-wheat chilling/photoperiod targets; decide photoperiod for all other crops (currently only wheat wired; non-wheat path must stay byte-identical until decided).
4. Size: harness + sweep M; with calibration L.

### B. Nutrient credits integration (M5-05/M5-19 remainder)
Wire into the recommendation band (currently nitrate-only): manure credits + OM credits + legume credits; fall-N gating (`fallAnhydrousAllowed<10C/day≥274` exists in `nutrient-timing.ts` — wire it); wet-spring loss calibrated to form/timing; late-spring/rescue timing; P/K/lime outputs; price-ratio validation; remaining rotations. Size M.
Duplicate note: `propertyTaxLiabilityCents` (tax.ts) vs `property-tax.ts:18` — engine file is canonical; leave both (24 owns tax.ts).

### C. Humidity/VPD path (M5-10 remainder — the one schema change in this chunk)
Wire `estimateFieldHarvestMoistureWithHumidityPct` (helpers exist, engine uses neutral-VPD):
1. Add RH to `DailyWeather` (`weather.ts:10-20`) + generators (`dailyWeather`, `weatherYear`), forecast confidence, validators.
2. Thread through `estimateHarvestMoisture` (`crop-completion.ts:279`) with neutral fallback.
3. Requires: state migration + `bun run golden:update` + CHANGELOG comparability entry (only sanctioned golden movement; coordinate via 26's refresh procedure).
4. Size M. Compat: humid days dry slower — update harvest tests intentionally.

### D. Stress integration weights + golden yield curves (M5-07 remainder)
Helpers + tick wiring exist. Add integration weights + golden yield curves; calibrate to USDA-like ranges per crop (bands feed Lane A item 16). Size M–L.

### E. Remaining agronomy acceptance
- Untreated-vs-treated loss-band scenarios + resistance/seedbank dynamics (M5-08 — no ledger row existed; add progress rows to plan 18).
- Catalog crop-protection products/labels; complaint-event emission (M5-17 remainder; `spray_field` wiring itself is DONE).
- Soil-layer follow-up: nitrate is one 0–15 cm pool; Darcy layering is a future chunk, not this one (record decision).
- Aeration night-tick application (helper exists 25-side; RH source decision lives here — caller-supplied temp/RH first, weather-RH after task C).

## Acceptance
`bun test` on owned patterns green; `tests/golden` green (except task C's sanctioned refresh); per-crop maturity sweep committed.

## Out of scope (other chunks)
Storage decay math (25, done), manure handling cost/time + frozen detection (22), MMP deadline enforcement mechanics (24), matrix text refresh (26).
