# Stage 2 — Deadlines

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do severity-scaled 24–72 hour deadlines, late fines and the routine-vs-compounding distinction work?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-husbandry.ts#disposalClock`, `#staleDisposalClock`, `#LATE_DISPOSAL_FINE_CENTS` (15,000), `#DISPOSAL_COMPOUND_DEADLINE_DAYS` (2) |
| Waste side | `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours(conditionSeverity)` (line 350), `#deadStockCompliance` (line 363) |
| Handler | `husbandry_task task=dispose` (`src/farmbench/tools/registry/animal-care.ts`, dispatch at 655/1678) and `manage_predation action=dispose` (`src/farmbench/tools/registry/predation.ts:98`) |
| Persisted state | death ordinals, disposal duty stamps, notices |
| Observation/alert | deadline hours and days since death in the disposal slice |
| Ledger/NAV | late fine posts; compounding posts nightly when enabled |
| Invariant | waste/predation invariants |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.
