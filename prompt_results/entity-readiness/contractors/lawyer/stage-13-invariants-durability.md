# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Partially functional** (LAW-04: the budget is lifetime; terminal-state durability is not established).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Invariants after the fee | `assertConsultationState` validates caps, ids, fee band, brief quality, topics, dates, suggestions, contract-review ids | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
| Invariants after `runTick` | included in `assertStateInvariants` | source-verified: `src/farmbench/engine/state/invariants.ts:121-200` |
| Across the year boundary | year/day persisted on the record | source-verified: `src/farmbench/engine/consultation.ts:436-450` |
| Too early / too late | early is allowed with a stale-review gate; a reply crossing the year is refused | source-verified: `consultation.ts:419-433,1289-1297` |
| Insufficient cash | `INSUFFICIENT_FUNDS`, no write | source-verified: `consultation.ts:408-414` |
| Duplicate | `DUPLICATE_CONSULT`, no charge | source-verified: `consultation.ts:356-387` |
| 365-day terminal state | not established: no run executed | runtime-probed: none |
| Money mint | none found; the lawyer path moves cash out only | source-verified: `consultation.ts:452-475` |
