# Stage 7 — Reorder probe

Question: swap the pass order — does payroll or scoring change incorrectly?

## Public-surface answer [source-verified]

There is no tool, config key, or CLI flag to reorder Night passes. The order is two source literals:

- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43` — sixteen system names; `assertSameSystemSet` (`:17-23`) rejects a different *set*, not a different order supplied by a caller (callers do not supply order at all; `runTick` iterates the constant).
- `src/farmbench/engine/finance-system.ts#createFinanceSystem:117-149` — literal call sequence; the day-365 patronage/tax swap at `:114-132` is the only conditional branch.
- `src/farmbench/engine/labor-system.ts#runNightDomainPasses:677-704` — literal labour-domain sequence.

Consequently a reorder probe cannot be run through the public tool surface; it would require editing source, which is outside an auditor's remit and would change the run hash (the golden/reference check in `package.json#scripts.check` would flag it). No such edit or probe was performed in this audit.

## What works / what is broken

The order is **enforced by construction** and therefore cannot be silently changed by an agent or a tool call — that is a strength. The weakness is testability/observability (F3): an agent cannot inspect the order, and a future source edit that swaps two domain passes would not be caught by `assertSameSystemSet`, only by a golden hash comparison after the fact.

## Fix

Export `LABOR_NIGHT_PASS_ORDER` and `FINANCE_NIGHT_PASS_ORDER` from their composers, have the composers iterate those arrays, add a test that asserts array contents, and publish both arrays plus the day-365 exception through a read-only `get_night_passes` tool. A reorder can then be probed via a test-only injection rather than a source edit.
