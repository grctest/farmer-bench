# 5. Run cap — 512 runs → permille fallback

**Verdict: FAIL (runtime-probed)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:764, 768-769, 1024-1028` — cap and fallback path.
- Runtime-probes never produced >2 encoded runs below the cell cap; the cell cap fires first for larger orders.
- Structural reasoning in SR-01 explains why the cap is effectively unreachable.

## What works

- When the cap is crossed in principle, `noteMaskFallback` emits the stable note and progress stays acres-exact.

## What is broken or missing for an AI agent

- The documented fallback was not observed; it is likely dead code.

## Fix

- Apply SR-01.

