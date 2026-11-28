# Domestic well (`domestic_well`) — current-source audit

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog-backed source, `WELL-<fieldId>` right, 1,440-min capacity/drought math, tariff, frost/winterisation/burst/setback/drainage and ledger settlement are live; two medium gaps remain. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, opening: one irrigable field with cash, no water right, horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/land-water.md`, `lat.md/catalog-domains.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

Catalog row `domestic_well` (`catalog/data/water/water.json:5-14`): well, 150 LPM, 25 ML/yr, 1.8 kWh/ML, 12¢/kWh, 92% reliability. `catalog/water.ts#loadWaterCatalog:10`, `#parseWaterCatalog:17` (duplicate-id guard), `#waterSourceById:41`, `#waterSourceReliableFlowLpm:49` (clamped 0..1 × max), `#waterSourceDroughtAvailability:63` (well cut `1 − 0.25·severity`), `#waterSourceCostCents:82`, `#selectWaterSource:118` (cost → reliability desc → id). `engine/water-rights.ts`: `wellId → WELL-<fieldId>` (`:90`), `acquireWaterRight:209`, `wellCapacityMm:270` (1,440 min × condition × `(1 − 0.25·drought)`), `checkIrrigationFeasibility:360`, `irrigationVolumeLitres:492` (`LITRES_PER_ACRE_MM=4046.8564224`), `irrigationEnergyCostCents:518`, `irrigationStageWeight:557`, `fieldWaterSetbackCheck:1035`, `applyIrrigateCompletion:1077`. Tools `tools/registry/water.ts#buy_water_right/#get_water_status`; Night `engine/water-operations.ts#advanceWaterOpsNight` (`labor-system.ts:699`); drainage `engine/tile-drainage.ts`.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| WA-01 | Medium | `PIPE_BURST_ACTIVE` is not returned by upfront feasibility; blocked only at work-order completion |
| WA-02 | Medium | `get_water_status` omits winterisation due day and burst-pipe state |
| WA-03 | Low | Energy tariff locked into the right at purchase; later catalog changes do not propagate |

## Now-fixed

Prompt's "no production caller" claims about `fieldWaterBudgetView` (`observability.ts:566`) and `frostGuardActiveOn` (`water-operations.ts:339`, `tools/registry/water-operations.ts:215`) are false in current source; `applyWinteriseCompletion` has live callers; frost protection, burst repair and drainage are wired.

## Stage index

Files: [01 identity](stage-01-identity-catalog.md), [02 right/cost](stage-02-right-acquisition-cost.md), [03 feasibility](stage-03-feasibility-gates.md), [04 selection/drought](stage-04-source-selection-drought.md), [05 volume/energy](stage-05-volume-energy-stage-weights.md), [06 yield/uniformity](stage-06-yield-effect-uniformity.md), [07 frost/winter/burst](stage-07-frost-winterisation-burst.md), [08 setbacks](stage-08-setbacks-environmental.md), [09 drainage](stage-09-drainage-interaction.md), [10 observation](stage-10-observation-alerts.md), [11 ledger/NAV](stage-11-ledger-nav-settlement.md), [12 profit](stage-12-profit-invariants-repeatability.md). Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

| # | Bottom line |
|---|---|
| 1 | PASS |
| 2 | PASS |
| 3 | PARTIAL (WA-01) |
| 4 | PASS |
| 5 | PASS |
| 6 | PASS |
| 7 | PASS |
| 8 | PASS |
| 9 | PASS |
| 10 | PARTIAL (WA-02) |
| 11 | PASS |
| 12 | NOT VERIFIABLE |
