# Stage 06 — Planting calendar: right, too early, too late (`cut_flowers`)

## Stage question
Are `PLANTING_SLOPES`, planting-date yield factors, soil-temperature gates, final-planting coverage and void factor live for `cut_flowers`, and is there enough season for four cuts?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | planting tool registered |
| Reachable | Pass | source-verified | window Apr 1–May 20 |
| Executed | Pass | source-verified | `plantingDateYieldFactor` consumed at planting |
| Effective | Pass | source-verified | late planting compresses GDD |
| Observable & recoverable | Pass (partial) | source-verified | guide shows window; no prevented-planting date |
| Settled & durable | Pass | source-verified | planting day persists |
| Repeatable & economical | Partial | source-verified | 4 cuts fit; insurance path missing |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Planting slopes/soil-temp gate | `src/farmbench/engine/timing-curves.ts:154-160` (`cut_flowers.optimalDay=112`, `minSoilTempC=5`) | source-verified | true |
| Planting date factor | `src/farmbench/engine/timing-curves.ts#plantingDateYieldFactor` | source-verified | exists |
| Seeding depth factor | `timing-curves.ts:781` (`cut_flowers {optimalIn:0.25}`) | source-verified | true |
| Final planting day for cut_flowers | `src/farmbench/engine/timing-curves.ts:956-994` — no flower entry, no RMA profile | source-verified | gap (Medium, CF-INSURE-01) |
| Final-planting coverage resolution | `timing-curves.ts:1018-1033` returns `no_deadline_priced` when no date | source-verified | true |
| Void factor constant | `timing-curves.ts:1032` (`FINAL_PLANTING_VOID_FACTOR=0.7`) | source-verified | true (not applied to flowers) |
| Window supports four cuts | catalog windows Jun–Sep; per-cut target 650 with 0.5 flowering fraction; arithmetic shows ≥4 half-cycles fit after an Apr–May planting | source-verified (arithmetic) | plausible |

## End-to-end trace
`plant_crop` → `isCropId` → catalog planting window → `soilTemperatureGate` (min 5 C) → `plantingDateYieldFactor` (optimum day 112) → stand created with `flowerCutting` initial ledger (`crop-completion.ts:1141-1146`) → gdd advances.

## Source-verified specifics
- Planting into cold soil is penalised through the min-soil-temp gate.
- `cut_flowers` has no final planting date, so prevented-planting insurance cannot key off a calendar for this crop.

## Gaps
- CF-INSURE-01: add a `cut_flowers` (and `sunflower_flowers`) entry to `NON_RMA_FINAL_PLANTING_DAYS` or an RMA profile so `finalPlantingCoverage` and prevented-planting paths are live.
- No explicit "four cuts fit the horizon" assertion exists; it is arithmetic from constants, not a checked invariant.
