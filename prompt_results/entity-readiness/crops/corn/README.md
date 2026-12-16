# corn - FarmBench individual-entity readiness audit

Entity: `corn` ("Corn (field)"). Prompt: `prompts/plan-prompt/crops-01-corn.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening
`standard`, horizon 365 days / 1,460 ticks. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: loop is exposed, reachable, executed, effective, observable,
  settled and repeatable through the shared crop machinery; magnitudes are
  provisional (`confidence: low`) and the nutrient baseline is not bound to the
  catalog ceiling.
- Economic viability: **not established**. No fixed-seed 365-day corn run was
  executed, so neither profit nor loss is claimed.

## Stage index (section 3)

| # | Stage | Document | Result |
|---|---|---|---|
| 1 | Identity, catalog, discovery | [stage-01-identity.md](stage-01-identity.md) | fully functional |
| 2 | Site and soil | [stage-02-site-soil.md](stage-02-site-soil.md) | fully functional |
| 3 | Nutrition | [stage-03-nutrition.md](stage-03-nutrition.md) | partially functional |
| 4 | Weather and climate | [stage-04-weather.md](stage-04-weather.md) | fully functional |
| 5 | Management practices | [stage-05-practices.md](stage-05-practices.md) | fully functional |
| 6 | Planting calendar | [stage-06-planting-calendar.md](stage-06-planting-calendar.md) | fully functional |
| 7 | Growth and monitoring | [stage-07-growth-monitoring.md](stage-07-growth-monitoring.md) | fully functional |
| 8 | Harvest timing | [stage-08-harvest-timing.md](stage-08-harvest-timing.md) | fully functional |
| 9 | Harvest execution and grading | [stage-09-harvest-execution.md](stage-09-harvest-execution.md) | fully functional |
| 10 | Sale economics by grade | [stage-10-sale-economics.md](stage-10-sale-economics.md) | fully functional |
| 11 | Storage, rot and spoilage-to-price | [stage-11-storage.md](stage-11-storage.md) | fully functional |
| 12 | Unsellable and failed output | [stage-12-unsellable.md](stage-12-unsellable.md) | fully functional |
| 13 | Profit, invariants, repeatability | [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md) | not verifiable |

Also: [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Entity anchors (source-verified)

- Catalog row `src/farmbench/catalog/data/crops/corn.json`: GDD 10/30/1,425 base days,
  planting Apr 15-Jun 5 (optimum Apr 25-May 20), harvest Sep 20-Nov 10,
  ceiling 220 bu/ac, spot 460c/bu, N reference 148 lb/ac, flags
  `row_crop`/`stubble_crop`/`storage_sensitive`.
- Seed 33,500 seeds/ac with a 0.955 final-stand fraction; varieties
  `corn-95rm`, `corn-105rm`, `corn-115rm`; `ip_corn` approves `seed-corn`.
- `src/farmbench/engine/yield.ts#WATER_STRESS_KY` corn entry
  `{overall:1.3, V6_V12:0.4, VT_R1:1.5, R2_R5:0.8}`; live stage-weighted ET path.
- `src/farmbench/engine/yield.ts#continuousCornYieldFactor` 5/10/15% ladder driven
  by `consecutiveCornSeasons` over bounded field history.
