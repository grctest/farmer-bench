# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Partially functional** (UN-01: lifetime cap; terminal-state durability not established).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Invariants after the fee | `assertConsultationState` | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
| Invariants after `runTick` | included in `assertStateInvariants` | source-verified: `src/farmbench/engine/state/invariants.ts:121-200` |
| Across the year boundary | year/day persisted | source-verified: `src/farmbench/engine/consultation.ts:436-450` |
| Too early / too late | staleness is gated; a cross-year reply is refused | source-verified: `consultation.ts:419-433,1222-1247` |
| Insufficient cash | `INSUFFICIENT_FUNDS`, no write | source-verified: `consultation.ts:408-414` |
| Duplicate | `DUPLICATE_CONSULT`, no charge | source-verified: `consultation.ts:356-387` |
| 365-day terminal state | not established: no run executed | runtime-probed: none |
| Money mint | none found; cash only leaves at booking and returns on cancel | source-verified: `consultation.ts:452-475,1424-1458` |
