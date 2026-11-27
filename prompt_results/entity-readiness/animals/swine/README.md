# Swine herd — agentic readiness (source-first audit)

**Overall verdict: Partially functional.** Technical support is broad; economic viability is **not verifiable** without a runtime run.

## Recorded context

- **Seed:** `batch025-swine` (fixed, recorded; no dispatcher probe authorized → runtime **not re-probed**).
- **Ruleset:** shipped catalog (`animals.json`, `provisional.ts`), no live model provider.
- **Opening scenario:** custom farm, `buy_livestock` for `swine`, confinement facilities; 4 phases/day, 365-day horizon.
- **Evidence:** source-verified throughout; no `runtime-probed` claims.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1 Identity/catalog/acquisition | `stage-01-identity-catalog-acquisition.md` | Fully functional |
| 2 Housing/siting | `stage-02-housing-siting.md` | Mostly functional |
| 3 Ration/nutrition (missing soy) | `stage-03-ration-nutrition.md` | Mostly functional |
| 4 Weather/thermal | `stage-04-weather-thermal.md` | Mostly functional |
| 5 Health/biosecurity | `stage-05-health-biosecurity.md` | Partially functional |
| 6 Breeding/lifecycle | `stage-06-breeding-lifecycle.md` | Mostly functional |
| 7 Daily chores | `stage-07-daily-chores.md` | Mostly functional |
| 8 Products/grading | `stage-08-products-grading.md` | Mostly functional |
| 9 Sell/cull/price | `stage-09-sell-cull-price.md` | Mostly functional |
| 10 Manure | `stage-10-manure.md` | Mostly functional |
| 11 Death/disposal/disease | `stage-11-death-disposal.md` | Mostly functional |
| 12 Profit/invariants/repeat | `stage-12-profit-invariants-repeatability.md` | Partially functional |

## Top source-verified findings

- **SW-01 (High):** ASF/PRRS and the 3-mile standstill / 30-day trace-back lock are **not** implemented in current source. `advanceHerdDisease` pathogen pool is `respiratory/enteric/mastitis/lameness` (+ dairy HPAI); the movement standstill helper exists (`arrivalStandstill`) but no ASF-specific radius/lock author.
- **SW-02 (Medium):** `swine_finish` is a canonical alias to `swine` (no distinct nursery/sow species); facility variants exist as distinct manure-facility rows but acquisition checks only generic housing headroom.
- **SW-03 (Medium):** catalog gestation is **114**, not 115, and matches `BREEDING_WINDOWS.sow`; the brief's 115-day value is stale.

See `findings-and-fixes.md` and `verification.md`.
