# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show ordered passes and fail-closed review in the settled ledger and score?

## Probe [runtime-probed]

`bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605 cents, hash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`. `bun run farmbench smoke --seed 1` advanced four phases. The no-op driver creates no task assignments, so the season contains no delegation review events; the run result carries no pass-order or verification fields.

## Verdict

- **Proven [source-verified]:** the fixed pass order exists in `CANONICAL_SYSTEM_ORDER`, `runNightDomainPasses` and `createFinanceSystem`; labour/delegation/performance precede finance; every finance posting is Night-only.
- **Proven [runtime-probed]:** a full seeded season completes with those systems wired.
- **Not proven:** fail-closed review in a settled ledger/score. No task was created or reviewed in the probe, and the run summary reports no `UNVERIFIED_DELEGATED_WORK` telemetry. The ledger itself is double-entry and hash-ordered (`ledger.ts#postLedgerEntry`, `finance.md#Ledger`), so a reorder would change the hash, but the agent cannot see the order in the result.

## Fix

Include `verification` telemetry (`reviewed`, `reviewedBad`, `unreviewed`, `criticalUnreviewed`) and the pass-order digest in the run result, and add a scripted seeded driver that delegates one critical task, leaves it unreviewed, and asserts the withheld-pay notice plus ranking exclusion. That would turn the fail-closed guarantee into settled evidence rather than source intent.
