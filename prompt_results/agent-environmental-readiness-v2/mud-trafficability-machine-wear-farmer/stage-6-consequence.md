# Stage 6 — Consequence (breakdowns, delays, costs)

Blocked or forced work must have real consequences.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Paused order | Status paused, resume metadata | `src/farmbench/engine/scheduler/index.ts:902-924` |
| Forced work | Override continues with extra wear/fuel | `src/farmbench/engine/machinery.ts:186-189,213-215,235-237` |
| Breakdown | Hazard roll and downtime | `src/farmbench/engine/machinery-system.ts:437-513` |
| Grounding | Condition < 40 stops work | `src/farmbench/engine/machinery.ts:704-707` |
| Frozen Night pause | Pauses on `frozen` soil reason | `src/farmbench/engine/machinery-system.ts:281-308`
| Repair cost | Quotes from condition basis | `src/farmbench/engine/machinery.ts` repair helpers |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** status/repair/resume tools surface the consequences.
- **Registration/availability:** standard.
- **Handler:** scheduler pause and machinery wear/breakdown.
- **Engine mutation:** order status, machine condition, `outOfService`.
- **Scheduler/Night caller:** both.
- **Persisted state/invariants:** paused orders and machine downtime fields.
- **Observation/alert:** pause notices, grounded notices, `IMPLEMENT_STRUCTURAL_BREAK`.
- **Ledger/NAV:** repair and replacement costs; lost opportunity from delay.
- **Source symbol file:line:** `src/farmbench/engine/machinery-system.ts:281-308,437-513`.
- **Evidence class:** source-verified.

## Verdict

**Functional.** Delays and forced-work penalties are real, and breakdowns cost downtime and cash. A saturated (not frozen) field is not re-paused by the machinery Night pass itself, which checks only the `frozen` reason (`machinery-system.ts:302-307`), relying on the scheduler for the wet case (F4).
