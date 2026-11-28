# Reorder probe

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Works by construction, not agent-observable  
**Evidence:** source-verified

## What the design promises

Prompt section 3.7 asks that swapping pass order not silently change payroll/scoring.

## What I checked against current source

- `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) and literal composer sequences fix the order; `assertSameSystemSet` checks set membership (source-verified).
- Any reorder changes the golden hash, so comparability gates catch it at release (source-verified).
- No source path lets an agent reorder passes at runtime; there is no `get_night_passes` tool (source-verified).

## Verdict

Works by construction, not agent-observable.

## Related findings

F3, F4
