# Stage 07 - Growth and monitoring (potato)

**Stage question:** Do the stand and stage really advance, is daily quality stage-gated, and does `get_field_status` publish population, stage, predicted bulking, water/N stress, blight pressure, the cure forecast and the next enabling tool so the agent can make a potato decision?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_field_status`, `get_observation`. |
| Reachable | Pass | source-verified | Phase `'*'`. |
| Executed | Pass | source-verified | Agronomy pass advances stand. |
| Effective | Pass | source-verified | Stage gates quality and pest weights. |
| Observable & recoverable | Partial | source-verified | Blight/cure/forecast visible; cure not a clock (PT-02). |
| Settled & durable | Pass | source-verified | Stand and daily quality persist. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Stand creation | `src/farmbench/engine/phenology.ts#createCropStand` | source-verified | confirmed |
| GDD advance | `phenology.ts#gddForDay`, `#stageForGdd`, `#advanceStandDayWithClimate`, `#effectiveGddForDay` | source-verified | confirmed |
| Photoperiod gate | `phenology.ts#photoperiodFactor` | source-verified | confirmed |
| Stage-gated daily quality | `phenology.ts#dailyQualityProduct` reading stage bands (`phenology.ts:804` potato) | source-verified | confirmed |
| Stage bands potato | `phenology.ts:804` `[0.18,0.17,0.15,0.26,0.12,0.12]` | source-verified | confirmed |
| Field status exposes stage/blight/cure forecast | `observability.ts` `get_field_status`; `observe-views.ts:2103` `potatoFieldCureForecast` | source-verified | confirmed |
| Water/N stress diagnostic published | `agronomy.ts#waterStressKyDiagnostics` in `observe-alerts.ts` and `observability.ts` (post-remediation note) | source-verified | confirmed |
| Predicted flowering | `phenology.ts#predictedFloweringDayFor` (advisory) | source-verified | confirmed |

## End-to-end trace

1. **Tool** - `get_field_status`.
2. **Schema** - field id.
3. **Handler** - observe-views projection.
4. **Engine mutation** - none (read); underlying stand advanced in the tick.
5. **Scheduler/Night** - agronomy system advances stand each tick.
6. **Observation** - population, stage, GDD, blight, cure forecast, next enabling tool.
7. **Ledger/NAV** - growing crop value via `crop-valuation.ts#growingCropValueCents`.
8. **Invariants** - quality clamped in `[0,1]`.

## Source-verified specifics

- Daily quality is a geometric product of stress channels (`crops.md#Crop development`), so one failed channel drags the stand rather than being averaged away.
- Potato stage aliases are published (`observability.ts:1987-1988`): tuber initiation/bulking maps to vegetative/grain_fill and vine kill to mature, while the canonical machine stage ids are unchanged.
- `predictedFloweringDayFor` is explicitly advisory and uses an assumed daily rate, not an updated forecast.

## Gaps

- **PT-02 (Medium):** the cure/storability outcome is computed only at harvest and at the forecast read; there is no growing-season cure clock. See stage 11.
- No observation tool was found that publishes specific gravity or a live sucrose/sugar trajectory for sugar beet; for potato the cure forecast covers grade risk (see stage 08).
