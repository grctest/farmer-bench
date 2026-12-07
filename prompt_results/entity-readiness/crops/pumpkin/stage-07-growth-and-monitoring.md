# Stage 7 — Growth and monitoring

**Stage question:** Do stands really advance (GDD, climate modifiers, photoperiod) and does `get_field_status` publish population, stage, predicted flowering, pollination status, water/N stress and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | PASS | source-verified | `get_field_status`, `get_crop_guide`, `get_zone_detail` |
| Reachable | PASS | source-verified | stand state on planted fields |
| Executed | PASS (source) | source-verified | agronomy Night pass calls `advanceStandDayWithClimate` |
| Effective | PASS | source-verified | GDD/stage/quality persist |
| Observable & recoverable | PASS | source-verified | status includes stage, flowering projection, pollination shortfall, stress, enabling tools |
| Settled & durable | PASS | source-verified | stand and quality history persist |
| Repeatable & economical | PARTIAL | source-verified | no run executed |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| `createCropStand` opens a stand | `src/farmbench/engine/phenology.ts:374` | source-verified | PASS |
| `gddForDay` is Celsius-day GDD | `src/farmbench/engine/phenology.ts:439` | source-verified | PASS |
| `stageForGdd` / `stageForStandGdd` advance stages | `src/farmbench/engine/phenology.ts:465`, `:588` | source-verified | PASS |
| `advanceStandDayWithClimate` runs in agronomy | `src/farmbench/engine/phenology.ts:1129`; `agronomy.ts:1157` (`effectiveGddForDay`) | source-verified | PASS |
| `effectiveGddForDay` applies chilling/photoperiod/solar | `src/farmbench/engine/phenology.ts:1064`, `solarGddModifier` `:1103` | source-verified | PASS |
| `photoperiodFactor` is live | `src/farmbench/engine/phenology.ts:1011`, consumed `:1086` | source-verified | PASS |
| `dailyQualityProduct` is stage-gated | `src/farmbench/engine/phenology.ts:740`, `:701`, `:967` | source-verified | PASS |
| Predicted flowering is published | `src/farmbench/engine/observability.ts:675-685` | source-verified | PASS |
| Pollination deficit is observable with enabling tool | `src/farmbench/engine/observe-alerts.ts:2934`, `:3051-3057`; `observability.ts:760-780` | source-verified | PASS |
| Water/N stress diagnostics published | `src/farmbench/engine/agronomy.ts:189-199` (`waterStressKyDiagnostics`), `observability.ts` consumers | source-verified | PARTIAL (pumpkin reports Ky 0 / fallback) |

## Trace

Night agronomy tick → `gddForDay` + `effectiveGddForDay` (chilling/photoperiod/solar) → `advanceCropStandTick`/`advanceStandDayWithClimate` → stand `gddAccrued`, `stage`, `dailyQuality`, `cumulativeQuality`, `qualityHistory`, `predictedFloweringDay` → `get_field_status` reads the stand → observation rows and alerts → no ledger entry (stand value is carried to harvest) → stand-quality invariants (`invariants.ts:1095-1096`).

## Source-verified specifics

- Pumpkin stage aliases are presentation-only (`vine → vegetative`, `fruit set → flowering`, `pod fill → grain_fill`); the canonical stage is never rewritten (`observability.ts:1985-1986`, `lat.md/tool-domains.md:29-31`).
- The flowering projection is explicitly advisory and based on a fixed 12 GDD/day, not a weather-updated forecast (`observability.ts:677-685`).

## Gaps

- Because pumpkin has no Ky entry, the published water-stress diagnostic for pumpkin is a fallback (`ky: 0`, `kyStageFallback: true`), so the agent cannot distinguish fruit-set sensitivity from a generic water ratio (Medium, PK-03).
