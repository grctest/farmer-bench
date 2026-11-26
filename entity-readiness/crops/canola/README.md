# FarmBench individual-entity audit: `canola` (Canola/rapeseed, spring type)

Standalone, source-first audit of one crop entity against the prompt at `plan-prompt/crops-08-canola.md`. Scope is the `canola` life cycle and the systems it directly depends on (a hired hive, a two-year rotation, comparison crops that must **not** credit it, a custom combine/header, a buyer, a bin). Livestock, bees-as-enterprise, orchard, greenhouse, processing and other crops are out of scope except where canola touches them.

## Audit configuration (recorded, not executed)

| Item | Value |
|---|---|
| Entity | `canola` / `Canola/rapeseed (spring type)` |
| Seed | 3 (fixed; seed 1 is documented unprofitable and not assumed representative) |
| Ruleset | `standard` |
| Opening scenario | shipped default opening farm (fertile limed loam, starting fleet incl. `grain_header_20ft`) |
| Horizon | 365 days / 1460 ticks, four phases |
| Provider / dispatcher probes | **not authorized — runtime not re-probed** |
| Evidence classes used | `source-verified`, `committed-artifact`, `historical`; **no `runtime-probed` success claims** |

Status is derived from current `src/` first; prior audits (`agent-readiness*/`, `code-quality*/`, sales/environmental) were not used to establish current status. All non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md` were read for intent; `plans/` and `deferred/` were not used for status.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partial** — identity, soil/weather, nutrient uptake, growth, generic harvest/grading, sale settlement, Night storage rot and NAV are wired; several canola-specific mechanics are cosmetic, unwired or mis-keyed (legume +2% credit, specialty-oil programme, 0.65 stand, oilseed test weight, crust/replant, flowering heat).
- **Economic viability: Not verifiable** — source-only; no fixed-seed canola-Nav counterfactual was run. The published reference profitability is whole-farm, not canola-specific (committed-artifact). A paid-hive yield-up check cannot be claimed from source alone.

## Findings summary

Counts: **Critical 0 / High 4 / Medium 9 / Low 5**. See `findings-and-fixes.md` for IDs, exact file/symbol fixes and positive/negative regression scenarios.

Top findings: `CAN-01` (legume +2% rotation quality wrongly granted to canola), `CAN-02` (no specialty-oil programme in `SPECIALTY_PROGRAMME_TERMS`), `CAN-03` (oilseed 50 lb/bu test weight ignored by `grainTestWeightBand`), `CAN-04` (crusting/replant cosmetic for canola), `CAN-05` (0.65 final-stand fraction never reaches yield potential).

## Documents

- `stage-1-identity-catalog-discovery.md` — catalog identity, 5.5 lb/ac, 0.65 stand, pollination flag, specialty oil
- `stage-2-site-soil.md` — best/worst ground, trafficability, rotation interval, legume-credit boundary
- `stage-3-nutrition.md` — 80 lb/ac N, uptake shapes, no legume N credit, over/stale/fall application
- `stage-4-weather-climate.md` — 5/30/1100 GDD, crusting, flowering heat, pollination gate, bee spray
- `stage-5-management-practices.md` — seedbed/depth/downforce, hive density, label/PHI/REI, no-till refusal
- `stage-6-planting-calendar.md` — window, optimum, soil-temp gate, final day 140, replant/insurance
- `stage-7-growth-monitoring.md` — stage advance, predicted flowering, observation and next tool
- `stage-8-harvest-timing.md` — moisture band, shatter/drydown, 13% gate, 50 lb/bu
- `stage-9-harvest-execution-quality.md` — header scope, combine settings, lot minting, rollback
- `stage-10-sale-economics-by-grade.md` — 1,050¢/bu, all outlets, grade/standing, buyer price trust
- `stage-11-storage-spoilage-price.md` — 8–10% safe band, bin prep, Night rot, self-heating, grade-to-price
- `stage-12-unsellable-failed-output.md` — severe-moisture rejection, sample grade, contract fallback, no mint
- `stage-13-profit-invariants-repeatability.md` — 365-day reconciliation, NAV buckets, guard paths, second season
- `findings-and-fixes.md` — ranked findings with fixes and regression scenarios
- `verification.md` — method, evidence policy, coverage and what was/was not verified
