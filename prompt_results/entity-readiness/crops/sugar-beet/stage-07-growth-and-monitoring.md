# Stage 07 - Growth and monitoring (sugar beet)

**Stage question:** Does the stand advance across 1,550 GDD, is daily quality stage-gated, and does `get_field_status` publish population, stage, predicted root bulking, water/N stress, sugar trajectory and the next enabling tool?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_field_status`, `get_observation`. |
| Reachable | Pass | source-verified | Phase `'*'`. |
| Executed | Pass | source-verified | Agronomy advances stand. |
| Effective | Pass | source-verified | Stage gates quality. |
| Observable & recoverable | Partial | source-verified | Sugar quality projected at field status; no live sucrose trajectory field found. |
| Settled & durable | Pass | source-verified | Stand/daily quality persist. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

- Stand: `phenology.ts#createCropStand`; advance `#gddForDay`, `#stageForGdd`, `#advanceStandDayWithClimate`, `#effectiveGddForDay`, `#photoperiodFactor`.
- Stage bands: `phenology.ts:805` sugar beet `[0.19,0.2,0.16,0.16,0.15,0.14]`.
- Stage-gated daily quality: `phenology.ts#dailyQualityProduct`.
- Field status sugar quality: `tools/registry/observability.ts:952-965` calls `sugarBeetQuality` from persisted state.
- Water/N stress diagnostics: `agronomy.ts#waterStressKyDiagnostics` published in `observe-alerts.ts` and `observability.ts`.
- Predicted flowering/bolting: `phenology.ts#predictedFloweringDayFor` (advisory).

## End-to-end trace

1. **Tool** - `get_field_status`.
2. **Schema** - field id.
3. **Handler** - observe-views projection.
4. **Engine mutation** - none (read); stand advanced in tick.
5. **Scheduler/Night** - `createAgronomySystem` per tick.
6. **Observation** - stage, population, stress, sugar/tare projection, next enabling tool.
7. **Ledger/NAV** - `crop-valuation.ts#growingCropValueCents`.
8. **Invariants** - quality clamped `[0,1]`.

## Source-verified specifics

- `sugarBeetQuality` at field status uses the same function as harvest (`observability.ts:952-965`), so the projection and settlement share one curve.
- Daily quality is a geometric product, so one failed stress channel drags the stand.

## Gaps

- **Medium-ish (recorded, not a separate finding):** the prompt asks for a sucrose trajectory *during* growth; the source exposes a current-quality projection, not an accumulating sucrose curve. The agent sees a snapshot, not a trend. This is a real observation gap but bounded.
- No probe of stage transitions across 1,550 GDD.
