# Stage 2 - Turnaround

Do `soilTestTurnaroundDays` and `addSoilTestBusinessDays` set a delayed availability day?

**Verdict: Fully functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | via `createSoilTestRecord` |
| Reachable | yes | called from `soil_test` |
| Executed | yes | `soilTestTurnaroundDays(turnaroundDraw)` (`src/farmbench/engine/soil-test.ts:398`) |
| Effective | yes | `availableAt = addSoilTestBusinessDays(sampledAt, turnaroundBusinessDays)` (`:399-402`) |
| Observable | yes | `turnaroundBusinessDays`, `availableAt` (`field-work.ts:1325-1326`) |
| Settled/durable | yes | stored on the test record |
| Repeatable | yes | uniform draw keyed by seed, `agronomy.soil_test`, absolute day, `soil-test:<field>:<id>` (`soil-test.ts:391-397`) |

## Trace

- `soilTestTurnaroundDays` validates the draw in `[0,1)` and maps 25/60/15 to 1/2/3 business days (`soil-test.ts:318-323`).
- `addSoilTestBusinessDays` walks days, skips Saturday/Sunday via `weekdayForRunDay`, and rolls the year (`soil-test.ts:326-350`).
- Invariant: `assertSoilTestRecord` recomputes `availableAt` and rejects a mismatch (`soil-test.ts:728-739`).
- Docs: `lat.md/precision-agronomy.md:25`.
- Evidence class: source-verified.

## What works

Bounded 1-3 business-day turnaround, seed-addressed and validated against persisted metadata.
