# Stage 7 — Growth and monitoring

**Stage question:** Do dry-bean stands advance through planted → emergence → vegetative → flowering → pod fill → mature, and does the agent see population, stage, predicted flowering, water/N stress, disease pressure and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | field status, crop guide, zone detail |
| Reachable | PASS | source-verified | stand on planted fields |
| Executed | PASS (source) | source-verified | `advanceStandDayWithClimate` in agronomy |
| Effective | PASS | source-verified | GDD/stage/quality persist |
| Observable & recoverable | PASS | source-verified | stage, flowering projection, Sclerotinia pressure, stress, enabling tools |
| Settled & durable | PASS | source-verified | stand and quality history persist |
| Repeatable & economical | PARTIAL | source-verified | no run |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| `createCropStand` | `engine/phenology.ts:374` | source-verified | PASS |
| `gddForDay` | `engine/phenology.ts:439` | source-verified | PASS |
| `stageForGdd` / `stageForStandGdd` | `engine/phenology.ts:465`, `:588` | source-verified | PASS |
| Climate advance + effective GDD | `engine/phenology.ts:1129`, `:1064`; caller `agronomy.ts:1157` | source-verified | PASS |
| Photoperiod factor | `engine/phenology.ts:1011`, `:1086` | source-verified | PASS |
| Stage-gated daily quality | `engine/phenology.ts:740`, `:701`, `:967` | source-verified | PASS |
| Pod-fill alias to grain_fill | `tools/registry/observability.ts:1985`; `lat.md/tool-domains.md:29` | source-verified | PASS |
| Predicted flowering published | `engine/observability.ts:675-685` | source-verified | PASS |
| Sclerotinia pressure published | `engine/observability.ts:650-670` | source-verified | PASS |

## Trace

Night agronomy tick → `gddForDay`/`effectiveGddForDay` → `advanceCropStandTick`/`advanceStandDayWithClimate` → stand `gddAccrued`, `stage`, `cumulativeQuality`, `predictedFloweringDay`, `infectionPressure`, `leafWetnessHours` → `get_field_status` → observation rows → no ledger → stand invariants.

## Source-verified specifics

- Dry bean uses the generic stage ladder; `pod fill` is a presentation alias of `grain_fill` and never rewrites the canonical stage.
- The flowering projection is advisory, based on a fixed 12 GDD/day (`observability.ts:677-685`).

## Gaps

- Flowering heat does not affect the stand because no `FLOWERING_HEAT_RULES.dry_bean` exists (recorded in stage 4/DB-05); the monitoring row therefore shows `floweringHotDays` only if some other path sets it.
