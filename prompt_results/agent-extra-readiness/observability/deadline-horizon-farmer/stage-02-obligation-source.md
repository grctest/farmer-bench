# Stage 2 — Obligation source

**Lens audit stage** of the deadline-horizon-farmer operational loop. Verdict: PASS — obligation source shared by deadlines, cash flow and tools..

## What works
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (57+) returns horizon-filtered payables without mutating state; horizon is clamped to `[1,365]`.
- Live callers: `observe-alerts.ts#namedDeadlines` (614, horizon 60), `observe-views.ts#buildObservationTail` (3094, horizon 14), `tools/registry/finance.ts` (849/899/1018/1191), `engine/farm-plan.ts` (187).

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/finance/obligations-night.ts#upcomingObligationItems` with five live call chains.

## Stage verdict
PASS — obligation source shared by deadlines, cash flow and tools.
