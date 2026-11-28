# Swine herd — agentic readiness (source-first re-audit, 2026-11-28)

**Overall verdict: Partially functional.** Core growth, ration and reproduction are live; the advertised reportable-disease capability is absent. Economic viability **not verifiable** (no dispatcher probe).

## Recorded context

- **Seed:** `batch025-rerun-2026-11-28` (fixed, nominal; no fixed-seed public-dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`animals.json`, `provisional.ts`, calibration registry); no live model provider.
- **Opening scenario:** empty farm; herd acquired via `buy_livestock`; 4 phases/day, 365-day horizon (yearIndex 0 → 1).
- **Evidence classes:** **source-verified** by direct reads; **committed-artifact** only for dated prior output; no `runtime-probed` claims. No `bun test`/`lat check`/live provider.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Mostly functional (SW-02) |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional (SW-04) |
| 3 Ration/nutrition | `stage-03-ration-nutrition.md` | Mostly functional (SW-05) |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Partially functional (SW-01, SW-06) |
| 6 Breeding/lifecycle timing | `stage-06-breeding-lifecycle.md` | Mostly functional (SW-03, SW-05) |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional (SW-07) |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional (SW-07) |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Mostly functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Current findings (7)

SW-01 (High) ASF/PRRS standstill + 30-day trace-back lock absent; SW-02 (Medium) `swine_finish` alias collapses nursery/sow roles; SW-03 (Low) brief's 115-day gestation is stale (engine/catalog 114); SW-04 (Medium) no pre-purchase manure-setback siting brief; SW-05 (Medium) 7 kg wean figure is a curve weight, gate is 2.45 kg; SW-06 (Medium) no dedicated bought-in quarantine tool; SW-07 (Low) ventilation chore and price literals are doc drift.

## Now-fixed / resolved since prior audit

- Catalog and engine both use **114-day** gestation (`animals.json`, `BREEDING_WINDOWS.sow` `livestock-breeding.ts:40`) — the "115-day drift" is a stale brief claim, not a current defect.
- `advanceReproduction` (`livestock-growth.ts:402`) has **no live callers**; the live Night authority is `advanceReproductionNight` (`advanced-reproduction.ts:214`). Attribution corrected.
- `cullClassForHerd` swine branch (`livestock-cohorts.ts:1424-1466`) does apply an aged-sow cull at the 900-day lifespan with the 0.4 replacement floor — earlier concern resolved.

See `findings-and-fixes.md` and `verification.md`. No claim is `runtime-probed`.
