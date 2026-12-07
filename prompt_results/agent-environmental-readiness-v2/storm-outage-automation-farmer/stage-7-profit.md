# Stage 7 — Profit

Does a fixed-seed 365-day year reward continuity and punish unhandled outages,
or are storms cosmetic?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | 1-day power proxy only (`operations.ts:855-879`) |
| Reachable | Yes | Power/tools |
| Executed | Yes | Outages burn fuel and stop work |
| Effective | Yes | Real utility cost and skipped automation |
| Observable | Partial | No season projection of outage cost |
| Settled | Yes | Ledger |
| Repeatable | Yes | Seeded |

## Per-stage trace

- Fuel cost posts to `utilities` (`power-system.ts:356-372`).
- Skipped rules leave work undone (`automation.ts:580-606`, `704-719`).
- `powerAvailable` also feeds a scored availability bucket
  (`src/farmbench/engine/scoring.ts:943`), so an unhandled outage affects the
  score.
- The status tool reports today's state and last night's executions, but no
  expected-season outage loss (`operations.ts:855-879`,
  `power-system.ts:743-751`).

## What works

Outages are consequential, not cosmetic: they cost fuel, stop automation and
feed scoring.

## What is broken/missing

The agent's economic read is a one-day proxy; it cannot weigh the cost of an
outage over the season against generator or automation investment (H1).
