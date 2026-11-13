# 21 — Agronomy Calibration + Remaining Wiring

Merged best-concept items: M5-01/02/03, M5-04, M5-05, M5-06, M5-07, M5-08, M5-10, M5-17 remainder, M5-18, M5-19 remainder, M7-19 aeration follow-up.
Lane: coding. Review-gated calibration values live in [10](10-external-review-queue.md) — this chunk does the engineering; reviewers bless the numbers.

## Owned files (exclusive)

`engine/agronomy.ts`, `phenology.ts`, `soil*.ts`, `nutrient-*.ts`, `yield.ts`, `pests.ts`, `application-constraints.ts`,
`harvest-moisture.ts`, `weather.ts`, `crop-completion.ts`, `timing-curves*`, `catalog/data/crops/*`, `grain-handling.json`.
Tests owned: `*agro*`, `*soil*`, `*weather*`, `*pheno*`, `*yield*`, `*gdd*`, `*maturity*`, `*nutrient*`, `*manure*`, `*pest*`, `*label*`, `*moisture*`, `*timing*`, `*vernal*`, `*photoperiod*`.

## Tasks

### G. Calendar-basis conversion bug (DONE 2026-11-13 — verified green)
Fixed as proposed: `janDayOfYearFromRunDay` (+ `runDayFromJanDayOfYear` inverse, round-trip tested, multi-year wrap)
in `core/calendar.ts`; converted the 4 call sites (crop-completion ×2, crop-zones, planting-tool warning); corrected
the "(crop-year day)" comment; removed the obsolete wheat special case; removed `cover_mix` from
`FINAL_PLANTING_DAYS` (non-insured → `no_deadline_priced`, slope fallback only). Basis-audit sweep result:
timing-curves was the only Jan-based table fed with run days (nutrient-timing, program/insurance/lender deadlines,
and frost gate verified run-based; pasture stages run-relative, calibration-crude only). Zone + field window tests
migrated to converted days; one alfalfa dispatcher expectation re-baselined intentionally (1.049325 → 1.12455).
Full engine/tools/runner/validity/season/golden green; no golden fixture moved; CHANGELOG comparability entry added.

## Done 2026-11-12/13 (verified in tree + tests green — erased from the task list)
- A. Maturity scale reconciled (°F packet ÷1.8, decision table in `catalog/data/crops/README.md`); per-crop golden phenology curves + typical-weather sweep committed (`phenology-maturity-sweep.test.ts` green).
- B. Manure/OM/legume/nitrate credits + fall-N gating + wet-spring retention + late-spring/rescue + P/K/lime guidance + price-ratio validation wired into `cornNitrogenRecommendation`; alfalfa on the legume band. Tool reports credits with `appliedToBand: false` (provisional values shown, not applied) — text accurate as-is; wiring tool→engine is a future decision, not a text fix.
- C. RH schema change landed (`relativeHumidityPct` + generator + forecast band + validators) and humidity-driven drydown threaded with neutral-VPD fallback; harvest tests updated. No state migration needed (weather derived); no golden moved.
- D. Per-crop stress weights (`CROP_STRESS_WEIGHTS`/`sensitivitiesForCrop`) wired at planting with variety composition; golden yield curves committed.
- E (mostly). Loss-band scenarios (`pestLossBand`, all 7 profiles), multi-season resistance projection, label coverage for all 4 SKUs, soil-layer decision recorded (nitrate stays one 0–15 cm pool). Complaint-event emission confirmed wired in crop-interventions.

## Remaining (verified open 2026-11-13)
- Weed-seedbank projection: the ledger row claims `projectWeedSeedbank`, but no such export/test exists — only `weedSeedbank` state + in-tick penalty in agronomy.ts. Either implement the projection or correct the row. Size S.
- `grain-handling.json` provenance note still says RH is not generated (now false — RH wired). One-line text fix + catalog-hash refresh via 26's procedure (hash changes; verify no golden movement). Size XS.
- Aeration night-tick application (helper + caller>weather>neutral source exist; tick does not call it — now unblocked by RH). Size S.
- `get_nutrient_advice` tool→engine credit wiring (currently reports-but-doesn't-apply by design; Landing it changes band values → intentional test updates + Lane-A sign-off on magnitudes). Size S–M.

### E. (Done 2026-11-12 — erased; loss bands + resistance + labels verified, soil decision recorded.)
- Soil-layer follow-up: nitrate is one 0–15 cm pool; Darcy layering is a future chunk, not this one (record decision).
- Aeration night-tick application (helper exists 25-side; RH source decision lives here — caller-supplied temp/RH first, weather-RH after task C).

## Acceptance
`bun test` on owned patterns green; `tests/golden` green (except task C's sanctioned refresh); per-crop maturity sweep committed.

## Out of scope (other chunks)
Storage decay math (25, done), manure handling cost/time + frozen detection (22), MMP deadline enforcement mechanics (24), matrix text refresh (26).
