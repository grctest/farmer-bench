# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Partially functional** (ACT-01: the early-day filing marker bypasses the day-300 window).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Invariants hold after the fee posts | `assertConsultationState` validates caps, ids, fee band, brief quality, topics, dates, suggestions | source-verified: `src/farmbench/engine/state/invariants-extra.ts:1438-1520` |
| Invariants hold after `runTick` | `assertStateInvariants` includes the consultation check | source-verified: `src/farmbench/engine/state/invariants.ts:121-200` |
| Across the year boundary | year indices are persisted on the record | source-verified: `consultation.ts:436-450`; `invariants-extra.ts:1438-1520` |
| Too-early path fails safely | a consult request is allowed in any M/A/E day, and its reply can write `tax_filed:` even before the day-300 filing window | source-verified: `consultation.ts:600-620`; `src/farmbench/tools/registry/finance-tax.ts:167-176` (ACT-01) |
| Too-late path | reply crossing the year boundary is refused without charge | source-verified: `consultation.ts:419-433` |
| Insufficient cash | `INSUFFICIENT_FUNDS`, no write | source-verified: `consultation.ts:408-414` |
| Duplicate request | `DUPLICATE_CONSULT`, no charge | source-verified: `consultation.ts:356-387` |
| 365-day terminal state | not established: no run executed | runtime-probed: none |
| Money mint | none found on the consult path; the tax markers are state changes, not cash | source-verified: `consultation.ts:452-475,600-620` |

## Notes

- The reply's tax markers are the main durability risk: they persist for the year and block the validated tools.
- No harness crash was found on a valid request; invalid persisted state is a TypeError guard, not a runtime fault.
