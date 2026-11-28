# Evidence and settlement

**Audit lens:** qualification daylight gate farmer  
**Stage verdict:** Gap — no gate telemetry in the settled year  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt section 3.8 requires a fixed-seed 365-day year showing only qualified, rested, daylight operators in settled work.

## What I checked against current source

- Runtime probe re-run: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…` (runtime-probed).
- The `noop_loop` driver performs no work orders, so no gate decision occurred; the result has no counters (runtime-probed).
- Gate flags in `get_work_orders` are computed on read and are not archived with the score (source-verified).

## Verdict

Gap — no gate telemetry in the settled year.

## Related findings

F3
