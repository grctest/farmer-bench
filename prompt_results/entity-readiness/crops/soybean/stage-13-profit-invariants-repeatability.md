# Stage 13 - Profit, invariants and repeatability

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - a fixed-seed 365-day
run is **not re-probed**. Nothing below estimates profitability from the reference numbers.

## Design intent (lat.md)

`lat.md/scoring.md#NAV and outcomes`, `lat.md/finance.md#Ledger` and
`lat.md/land-water.md#Crop history and rotation` make NAV a projection of posted entries and
rotation memory a bounded four-season store.

## Trace

| Seam | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| InputStreams | 140,000 seeds/ac; 30 lb N reference; P/K via fertilizer; lime; protection; 214 L/ha metadata | `soybean.json`; `src/farmbench/catalog/seed-populations.ts`; `src/farmbench/engine/nutrient-demand.ts#NUTRIENT_REMOVALS` |
| Seed cost | One-cent/seed SKU flanked by the published 10%-of-gross floor | `src/farmbench/engine/crop-valuation.ts#provisionalCropSeedCostCents`; `src/farmbench/catalog/economics.ts#FLOOR_PRICED_SEED_COST_SHARE` |
| Harvest revenue | Lot value = 1,150 x settled value factor - dockage; sale caps at grade-adjusted market | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger | Balanced postings only, monotonic ids | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` |
| NAV | Inventory + growing crops + other assets less liabilities | `src/farmbench/engine/scoring.ts#computeNav`, `#computeDetailedNav`, `#navAssetTotalCents` |
| Invariants | Checked in tick, dispatcher, scheduler, effects, persistence | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/tick.ts#runTick` |
| Rotation memory | Four-season field history; +2% for a legume predecessor, consecutive penalty, pathogen pressure | `src/farmbench/engine/crop-quality.ts#refinedRotationQualityFactor`, `#rotationPathogenPressure`; `src/farmbench/engine/field-history.ts#rotationAcceptance` |
| Second season | A new stand can follow on the same field; history bounded to four seasons | `src/farmbench/engine/field-history.ts#withFieldHistoryOncePerCropYear` |
| Guard paths | Late planting (0.7 void), untrafficable refusal, broken combine downtime, wet bin (clocks/heating) | stages 5, 6, 9, 11 |

## Source arithmetic (not a run)

At the published catalog ceiling and price: 70 bu/ac x 1,150 c/bu = **80,500 c/ac gross**.
Published indicators: seed = 10% of gross = 8,050 c/ac; N = 30 lb x 55 c/lb = 1,650 c/ac;
gross margin indicator = **70,800 c/ac** before P/K, lime, protection, fuel, drying, freight,
labour, machinery and land rent. Nutrient replacement at 60 bu/ac (0.8 lb P2O5 + 1.3 lb K2O)
is 48 lb x 60 c + 78 lb x 55 c = 7,170 c/ac. Realised yield is `yieldPotential x
cumulativeQuality` with the 0.875 stand fraction, so the ceiling is not a typical yield.

## Evidence matrix

| Gate | Result |
|---|---|
| Ledger/NAV settlement once and durable | Yes by construction (balanced postings, invariants, NAV from postings); not runtime-probed |
| Rotation memory durable across a second season | Yes by source (four-season bounded history consumed daily); not runtime-probed |
| Consecutive soybean pressure | Yes (interval 1, pressure capped at 1) |
| Guard paths fail safely | Source-verified for refusals/downtime/bin clocks; not runtime-probed |
| Second cycle works | Every season writes a new stand and history record; no code-level one-season lock identified - not runtime-probed |
| 70 bu/ac and 1,150 c/bu distinct from generic oilseed | Price is the soybean row; the ceiling is not a hard bound (SOY-01) |
| Economic viability | **Not established** - no authorized fixed-seed run; catalog arithmetic above is an indicator, not a profit result |

## Findings

- **SOY-01 (High)** - the ceiling is not a bound, so a "70 bu/ac" economic plan can be exceeded by declared zones rather than by agronomy.
- **SOY-12 (Low)** - orphan helpers weaken the audit trail but not the loop.

## Verdict

Partially supported technically (the settlement and memory machinery is real); economic
viability is **not established** from source alone. A fixed-seed 365-day soybean run with a
second season and the four guard paths is the required next evidence step.
