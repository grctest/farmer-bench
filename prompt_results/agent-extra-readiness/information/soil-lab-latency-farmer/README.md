# Soil-lab-latency farmer — readiness audit index

Scope: one narrow systems lens — **is soil-test value genuinely delayed, noisy, and decision-relevant through the public tool surface of a 365-day seed-1 season?** The audit submits `soil_test`, polls `get_soil_report`/`get_soil_status` across business days, varies `scout_field_visit` conditions, and follows the nitrate credit into `get_corn_mrtn_n_rate_band` and a real `fertilise_field` work order. It does not audit broad profitability, MRTN recommendation math, lime prescriptions, the farmer's home life, or succession planning.

## Probe setup

All observed results were produced by running the repository's dispatcher with Bun (`export PATH="/workspace/.tools:$PATH"`) and `FARMBENCH_DATA_DIR=/tmp/opencode/probe-information-15`. No live model provider was invoked. No report value was hand-authored: every number below is from an actual command/probe run against `createRun({seed:'1'})` → `createSession` → `invokeTool`, with clock advanced by the dispatcher's own `advanceSessionPhase`.

Probes actually executed:

| Probe | Command / entry point | Observed |
|---|---|---|
| P1 — registration | `listTools()` through dispatcher | `soil_test`, `get_soil_report`, `get_soil_status`, `scout_field_visit`, `fertilise_field`, `get_corn_mrtn_n_rate_band` all `registered=true` |
| P1 — submission | `invokeTool(session,'soil_test',{fieldId:'F-001'})` seed 1, day 1 | `costCents:3000` (3×$15), `turnaroundBusinessDays:2`, `availableAt:{0,3}`, `appliedNitrateCreditKgHa:30.375`; soil nitrate **35 → 65.375 at submission**; cash 10,000,000 → 9,997,000 |
| P1 — pending read | `get_soil_report` / `get_soil_status` day 1–2 | `status:'pending'`, no `composites`, no `nitrateCredit`; `ageDays:0→1`; `validityWindowDays.status:'provisional guidance; age is reported without expiry enforcement'`; alias returned identical history |
| P1 — availability | poll to day 3 | `status:'complete'`, composites appear, `nitrateCredit.available:true` (`measured 30.375`, `freshness 1`), `ageDays:2`; soil nitrate still 65.375 (no second application) |
| P1 — advisory | `get_corn_mrtn_n_rate_band` before → after | `nitrateCredit.available:false`, min 135 → after min **107.900062875**, base 135, `lbPerAcre:27.0999`, `adjustmentsApplied:['soil_test_nitrate']` |
| P2 — scout variance | two fresh seed-1 runs; one with `scout_field_visit(focus='nutrient')` + `(focus='moisture')` | identical credit `30.375`, identical `uncertaintyMultiplier:1`, identical analytes `{ph:6.1,P:9,K:41,NO3:15,NH4:10,OM:3.2}` after availability |
| P2 — arg wiring | `soil_test` with `samplingConditions:{daysSinceFertilizerApplication:3, precipitationPastSevenDaysMm:120, …}` | `warnings:[]`, `uncertaintyMultiplier:1`, stored conditions still state-derived; derived water `0.14` vs waterlog threshold `0.4167` |
| P2 — engine mechanic | direct `createSoilTestRecord` with flagged conditions, same seed/day | warnings `recent_fertilizer_or_manure` + `recent_heavy_rain`, `uncertaintyMultiplier:2`, nitrate `14→13`, `soilTestNitrateCredit→null` |
| P2 — IDW | `soil_test(samplingMode:'precision_grid')` | 16 composites, 3 management zones, prescriptions; no `idwSurface` while pending; after availability `idwSurface.points.length:25`, method `inverse_distance_weighting` |
| P3 — rate keys | `fertilise_field` with each key form | `rate_lb_ac` reaches handler; `rateLbPerAc` passes schema but handler sees no rate; `rateLbPerAcre` is handler-valid but schema-rejected |
| P4 — decision (mirror) | buy `fertilizer-n`, `soil_test`, then `fertilise_field({rate_lb_ac: band.minimumRateLbNPerAcre})` | credit 35.438 → band min **103.3834066875** (base 135) → real work order `WO-001 status:'active' rate:103.3834066875` |
| P5 — settlement (mirror) | two full 1,460-phase seed-1 seasons | control `profitCents:-1760487`, `terminalNav:24825513`; soil-test-all `-1763487`, `24822513` — delta is exactly the −3,000 cent test fee |
| P6 — turnaround (mirror) | `soilTestTurnaroundDays` + `addSoilTestBusinessDays` + seed sweep | bounds `0→1, .24→1, .25→2, .84→2, .85→3`; seeds 1–5 give `2,1,1,2,3`; Friday day 5 +1 business day → Monday day 8; seed-1 rerun identical |

Environment note: a parallel agent corrupted an unrelated brace in `src/farmbench/engine/soil-grading.ts` mid-audit (mtime 05:47), so P4–P6 ran against a `/tmp` mirror of `src/` with only that single brace repaired. P1–P3 ran against the original workspace sources before the corruption. No workspace `src/`, `tests/`, `lat.md/`, or code was modified by this audit.

## Stage documents

1. [Sampling](01-sampling.md) — composite cost and where sampling conditions actually come from.
2. [Turnaround](02-turnaround.md) — bounded, seed-addressed draw and business-day availability.
3. [Availability gate](03-availability-gate.md) — pending/complete gating in `get_soil_report`/`get_soil_status`.
4. [Noisy reading](04-noisy-reading.md) — condition uncertainty, composite noise, and IDW raster.
5. [Credit timing](05-credit-timing.md) — when `soilTestNitrateCredit` is applied vs displayed.
6. [Dating](06-dating.md) — information-date arithmetic and staleness disclosure.
7. [Decision](07-decision.md) — whether the credit changes a real `fertilise_field` N rate.
8. [Evidence and settlement](08-evidence-and-settlement.md) — what reaches soil state, cash, NAV, and the season.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `soil_test` applies the nitrate credit to soil at submission (P1: nitrate 35→65.375 on day 1) while the result is still `pending` until day 3; `soilTestResultAvailable` gates the reads but not the real mutation.
2. **High** — `scout_field_visit` conditions never reach the reading (P2: identical analytes and credit with/without nutrient+moisture scouting); conditions are state-derived and the `soil_test` arg is ignored.
3. **High** — the waterlogging warning is effectively unreachable from state-derived conditions: P2 derived `waterContentFraction 0.14` from `waterMm/1000` against a dimensionless saturation threshold `0.4167`.

## Documentation grounding

Design intent read: all non-test `lat.md/*.md` files plus root `README.md`. Primary anchors: `lat.md/precision-agronomy.md#Soil testing:13-17`, `lat.md/information-programs.md#Information dating:39-43`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/crops.md#Soil:7-11` and `#Nutrients and fertilizer:37-41`, `lat.md/simulation#Phase clock`, `lat.md/core-primitives#Calendar`, `lat.md/navigation`.
