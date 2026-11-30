# Sheep flock — agentic readiness (source-first re-audit, 2026-11-28)

**Overall verdict: Partially functional.** Caps, four-part ration, copper withdrawal, 147-day gestation, wool shear gate and an aged-ewe cull are live; remaining gaps are a pre-purchase siting brief, the mineral-substitute wording, and several Low documentation/terminology drifts. Economic viability is not verifiable.

**Recorded context** — Seed: none pinned (no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**). Ruleset: shipped catalog (`animals.json`, `provisional.ts`, calibration registry). Opening scenario: empty farm, 8–80 head via `buy_livestock`, pasture with paddock rest, hay/mineral (never cattle mineral-mix); 4 ticks/day, 365-day horizon. Evidence: **source-verified** by direct reads; dated prior outputs are **committed-artifact** only. No `bun test`/`lat check`/check chain run.

## Renewal (current source, 2026-11-30)

Verdict renewed against current source: **Partially functional**. 5 finding(s) remain open; 5 previously reported finding(s) are resolved. See `findings-and-fixes.md` for exact closing symbols.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional (source) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly (SH-04) |
| 3 Ration/copper | `stage-03-ration-nutrition.md` | Mostly (SH-01; SH-02 resolved) |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly (SH-05) |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Fully functional (source) |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | Mostly (SH-03) |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly (SH-06) |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly (SH-05/SH-07) |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Mostly (SH-07/SH-08) |
| 10 Manure | `stage-10-manure.md` | Fully functional (source) |
| 11 Death/disposal | `stage-11-death-disposal.md` | Fully functional (source) |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Technical only |

Stage verdicts in the table above are historical; the renewal section and each stage's `## Renewal (current source)` paragraph carry current status (2026-11-30).


Current findings (7): `findings-and-fixes.md`. **SH-02 (formerly High) is RESOLVED** — see the now-fixed section there. No claim in this folder is `runtime-probed`.
