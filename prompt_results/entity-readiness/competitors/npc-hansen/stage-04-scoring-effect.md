# Stage 4 - Scoring effect

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY = 20` in `competitor-arena.ts` | source-verified | pass |
| Reachable | `src/farmbench/engine/scoring.ts#npcCapacityNavAdjustmentCents` applies a bounded arena-occupancy adjustment gated on `state.competitors` | source-verified | pass |
| Executed | `scoreFarmRun` applies it; absent arena returns unchanged state (bit-identical) | source-verified | pass |
| Effective | Adjustment is proportional to occupancy (bps = round(occupancy x 20)) | source-verified | pass |
| Observable | NAV breakdown carries the adjustment | source-verified | pass |
| Settled | Bounded, signed, and reconciles into the NAV total | source-verified (shape) | pass |

**Verdict.** Pass for wiring. The dead farm-NAV lever finding (NH-01) is resolved; do not re-report.
