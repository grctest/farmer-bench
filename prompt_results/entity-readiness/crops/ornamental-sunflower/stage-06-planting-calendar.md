# Stage 06 — Planting calendar: right, too early, too late (`sunflower_flowers`)

## Stage question
Are `PLANTING_SLOPES`, planting-date factors, soil-temperature gates, final-planting coverage and void factor live, leaving enough season for a bloom cut? Does a replant order rebind resources, and do prevented-planting paths use the same calendar?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | plant tool |
| Reachable | Pass | source-verified | window May 1–Jun 15 |
| Executed | Pass | source-verified | planting factors |
| Effective | Pass | source-verified | late planting compresses GDD |
| Observable & recoverable | Pass (partial) | source-verified | guide shows window; no prevented-planting date |
| Settled & durable | Pass | source-verified | |
| Repeatable & economical | Partial | source-verified | insurance path missing |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Planting slopes/soil-temp gate | `src/farmbench/engine/timing-curves.ts:160-166` (`optimalDay=140`, `minSoilTempC=6.7`) | source-verified | true |
| Depth factor | `timing-curves.ts:782` (`optimalIn:0.5`) | source-verified | true |
| Final planting day | `timing-curves.ts:956-994` — no flower entry, no RMA profile | source-verified | gap (Medium, OS-INSURE-01) |
| Coverage resolution | `timing-curves.ts:1018-1033` → `no_deadline_priced` | source-verified | true |
| Void factor | `timing-curves.ts:1032` (0.7, not applied to flowers) | source-verified | true |
| Bloom cut fits season | 3 windows Jul–Sep; per-cut target 720, flowering fraction 0.5 | source-verified (arithmetic) | plausible |

## End-to-end trace
`plant_crop` → window May 1–Jun 15 → soil temp gate (6.7 C) → planting-date factor (optimal day 140) → stand with flower ledger.

## Source-verified specifics
- Cold-soil planting is penalised; `sunflower_flowers` is warmer-soil than cut_flowers (6.7 vs 5 C), consistent with its tropical origin.
- No final planting date means prevented-planting insurance is inert.

## Gaps
- OS-INSURE-01: add a final-planting entry or RMA profile and route replant/insurance through `finalPlantingCoverage`.
- No explicit assertion that a bloom cut fits the horizon; arithmetic only.
