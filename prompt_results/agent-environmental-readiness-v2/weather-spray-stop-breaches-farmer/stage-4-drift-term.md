# Stage 4 — Drift term

Does deposition physically cause violations? `applySprayTicketDriftTerm`, `driftDepositionFactor`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | multiplier is used; wrapper is not |
| Reachable | Yes | `driftDepositionFactor` has four live callers |
| Executed | Yes | geometry computed on completed spray |
| Effective | Yes | scales drift-complaint odds and bee exposure |
| Observable | Partial | not previewed before booking |
| Settled | Yes | complaint → standing → terms |
| Repeatable | Yes | seeded exposure roll |

## Trace

- Tool/schema: ticket fields `mapRef`, `bufferM`, `stopRule`, `rateCardId`, `readBack` (`src/farmbench/engine/spray-ticket-terms.ts:35`).
- Handler: `sprayTicketDriftMultiplier` (`:169`) returns 0.5 for a complete read-back ticket, 0.75 for a specified ticket, the vague-hours multiplier for a vague one, else 1. `applySprayTicketDriftTerm` (`:188`) wraps it with range validation but **has no live caller**. Deposition is `driftDepositionFactor` (`src/farmbench/engine/weather.ts:1586`): zero when the target is inside the buffer or upwind beyond 60°, else directional × distance decay × wind push.
- Engine mutation: the multiplier is applied at `src/farmbench/engine/crop-operations.ts:1163` and passed into both `priceSprayStopBreach` and `applySprayDriftComplaints`.
- Scheduler/Night caller: spray completion; drift complaints route through `applySprayDriftComplaints` (`src/farmbench/engine/crop-interventions.ts:342`).
- Persisted state/invariants: drift complaint chain on the neighbour (`DriftComplaintChain`, `src/farmbench/engine/community.ts:805`).
- Observation/alert: `SPRAY_DRIFT_COMPLAINT` notices; field views expose drift risk via `observe-views.ts:625`.
- Ledger/NAV: indirect through standing/terms; no direct drift ledger line.
- Source symbols: `src/farmbench/engine/spray-ticket-terms.ts:169`, `:188`; `src/farmbench/engine/weather.ts:1586`; `src/farmbench/engine/crop-interventions.ts:287`, `:342`.
- Evidence class: `source-verified`.

## Notes

`driftDepositionFactor` is genuinely physical: it consumes source/target geometry, wind direction and label buffer, and is shared by crop spray, bees and observation. The ticket multiplier is a coarse three-band discount on complaint odds rather than a continuous function of how well the ticket was written. `applySprayTicketDriftTerm` is dead (Low, FB53-L1).
