# Evidence and settlement

**Audit lens:** night labour finance close farmer  
**Stage verdict:** Gap — no review telemetry in seeded year  
**Evidence:** runtime-probed

## What the design promises

Prompt section 3.8 requires ordered passes and fail-closed review visible in the settled ledger and score.

## What I checked against current source

- Runtime probe re-run: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…` (runtime-probed).
- The noop driver assigns zero tasks, so no delegation review occurs; run result has no verification telemetry (runtime-probed).

## Verdict

Gap — no review telemetry in seeded year.

## Related findings

F5
