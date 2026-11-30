# Gate 02 — Immediate and stateful

Gate 2 requires that the failure stamps a persisted legacy field with cause and year/day identity.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Clock order | Tick order and phase close stamp year/day without healing | `src/farmbench/engine/tick.ts#runTick` |
| Canonical order | Canonical system order prevents re-run or deletion | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` |
| Horizon | Season horizon bounds the 365-day wrap and 730-day continuation | `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` |
| Field legacy | Field state carries seedbank, carryover, compaction and history | `src/farmbench/engine/state/field-state.ts#FieldState` |
| Episode | Health episode state stamps disease and quarantine | `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState` |
| Herd disease | Herd disease field persists the episode linkage | `src/farmbench/engine/state/herd-state.ts#HerdState.disease` |
| Block age | Perennial block age, crop load and yield history stamp | `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` |
| Debt marker | Uncovered-obligation marker stamps unpaid amounts | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Standing key | Buyer standing key stamps the counterparty | `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` |
| Notice year | Notice year index stamps absolute year identity | `src/farmbench/engine/state/record-state.ts#NoticeState.yearIndex` |

Verdict: Pass

Evidence class: source-verified
