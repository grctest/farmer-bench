# Feedlot (`feedlot`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-04-feedlot-cattle.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.** (Original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged.)

- Technical support: catalog identity (0-60, 120000c/head), 60-head housing cap, 600/1,000-head manure facilities, cattle-grain+hay ration with silage substitute, THI intake, starter/grower/finisher gain factor, 380 kg placement to 650 kg market, beef carcass grade with a ration/health ceiling, withdrawal and carcass gate, manure and mortality are present.
- Economic result: **not established.** Carcass 210c/lb is a provisional anchor; no fixed-seed season was run.

### Enhancement pass

Re-verified against current source: 6 findings -> 4 confirmed, 2 corrected, 0 invalidated, 0 new. FF-F01 (age-based phase bands) and FF-F04 (`beef_feedlot` alias) remain real; FF-F03 is narrowed to the missing mud/wet-pen input (cold stress is modelled); FF-F05's "symbol does not exist" claim is corrected (it is the tick system). No runtime probe.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Partially functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Partially functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Partially functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Fully functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding and lifecycle timing | Partially functional | [stage-06-lifecycle-timing.md](stage-06-lifecycle-timing.md) |
| 7 | Daily chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and quality grading | Fully functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Sell timing and price by quality | Fully functional | [stage-09-sale-pricing.md](stage-09-sale-pricing.md) |
| 10 | Byproducts and manure | Fully functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Fully functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

Open findings: 6 (0 Critical, 0 High, 4 Medium, 2 Low) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
