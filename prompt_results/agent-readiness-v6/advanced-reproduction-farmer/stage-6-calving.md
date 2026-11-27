# Stage 6 — Calving (partially functional)

Assisted pregnancies enter the same gestation/birth path as natural service, but the transfer path's forecast-only parturition row must not be mistaken for a birth.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | breeding state via `get_herd_status`; no assisted-specific calving tool |
| Reachable | Pass | source-verified | `breeding:{status:'bred',daysBred:0}` set by Night AI (`advanced-reproduction.ts:~260`) |
| Executed | Pass | source-verified | `advanceHerdGestation` `src/farmbench/engine/livestock-breeding.ts`; `advanceHerdForTick` `src/farmbench/engine/livestock-tick.ts` |
| Effective | Pass | source-verified | `recordHerdBirth` `src/farmbench/engine/livestock-nutrition.ts` credits the calf (design doc) |
| Observable | Pass | source-verified | colostrum reserves and births on herd state |
| Settled | Pass | source-verified | herd value/head changes scored by `scoreFarmRun` |
| Repeatable | Pass | source-verified | single authority `advanceHerdGestation` |

## Trace

`lat.md/livestock.md#Detail levels` identifies `advanceHerdGestation` as the live Night breeding authority and `advanced-reproduction.ts#advanceReproductionNight` for timed AI; `livestock-growth.ts#advanceReproduction` is advisory only. The forecast-only parturition row written by `transferEmbryo` is not a birth; the recipient's `daysBred` is authoritative. `BREEDING_WINDOWS` gate gestation progression.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Assisted conception enters shared gestation | source-verified | `advanced-reproduction.ts:~260` sets `breeding.status='bred'`; `lat.md/livestock-systems.md#Advanced reproduction` |
| Growth-curve helper is advisory | source-verified | `lat.md/livestock.md#Detail levels` |

No finding at this stage. No runtime probe.
