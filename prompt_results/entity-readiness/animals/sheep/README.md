# Sheep (`sheep`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-05-sheep.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- Technical support: 8-80 flock, hay+sheep-mineral ration with cattle mineral-mix forbidden, copper-toxicity assessment, 147-day gestation, 1.5 litter, annual shear with wool grade, flystrike shorn/unshorn risk, FAMACHA/scrapie routines, lame-ewe cull, lamb/wool prices and manure are present.
- Economic result: **not established.** Lamb 180c/lb and wool 113c/lb are provisional; no fixed-seed run.

## Enhancement pass

Re-verified every finding against current source: 2 confirmed, 2 corrected (SH-08, SH-F03), 1 invalidated (SH-F04 - the ram-EPD consequence is traced to live tick/observation consumers), 1 new (NEW-01 - lambing resets the herd age clock and blocks rebreeding for 240 days). The overall verdict is unchanged. See [findings-and-fixes.md](findings-and-fixes.md).

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity, catalog and acquisition | Fully functional | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2 | Housing and siting | Partially functional | [stage-02-housing-siting.md](stage-02-housing-siting.md) |
| 3 | Ration and nutrition (copper trap) | Fully functional | [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md) |
| 4 | Weather and thermal conditions | Fully functional | [stage-04-weather-thermal.md](stage-04-weather-thermal.md) |
| 5 | Health and biosecurity | Fully functional | [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md) |
| 6 | Breeding and lifecycle timing | Partially functional | [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md) |
| 7 | Daily chores | Fully functional | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8 | Products and grading (wool/lamb) | Fully functional | [stage-08-products-grading.md](stage-08-products-grading.md) |
| 9 | Sell/cull and price by quality | Fully functional | [stage-09-cull-pricing.md](stage-09-cull-pricing.md) |
| 10 | Byproducts and manure | Fully functional | [stage-10-manure-byproducts.md](stage-10-manure-byproducts.md) |
| 11 | Death, disposal and disease failure | Partially functional | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12 | Profit, invariants and repeatability | Partially functional | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

Open findings: 5 active (0 Critical, 0 High, 3 Medium, 2 Low), plus 1 invalidated (SH-F04) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
