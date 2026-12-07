# Stage 2 - Reference run

Does `scripts/reference-year.ts` from a committed seed produce a readable artifact containing the required fields?

## What the loop expects

`reference-year.ts` should call the shared recompute and write `docs/reference/scripted-year-baseline.json` with attempts, scenarios, bands and lens counterfactuals.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `reference:year` script; `REFERENCE_OUTPUT` (`scripts/reference-year-common.ts:8-14`). |
| Reachable | Pass | `bun run reference:year` (package scripts). |
| Executed | Pass | Source trace: `const { years, attempts } = await computeReferenceAttempts()` (`scripts/reference-year.ts:24`). |
| Effective | Pass | Writes a JSON artifact with `years`, `seeds`, `attempts`, `mechanicScenarios`, `mechanicBands`, `lensCounterfactuals` (`reference-year.ts:55-72`). |
| Observable/recoverable | Pass | Logs a summary line (`reference-year.ts:73-75`). |
| Settled/durable | Pass | `writeFileSync` to the committed path (`reference-year.ts:71-72`). |
| Repeatable/economical | Partial | Three 365-day dispatcher runs plus 120 lens counterfactuals; expensive but deterministic. Not measured here. |

## Per-stage trace

- Tool/schema: `bun run reference:year`.
- Registration/availability: `scripts/reference-year.ts`, `scripts/reference-year-common.ts`.
- Handler: top-level module script (`import.meta`-less; runs on import).
- Engine mutation: none persisted in engine state; runs the scripted driver.
- Scheduler/Night caller: the driver advances the season.
- Persisted state/invariants: artifact file.
- Observation/alert: console summary.
- Ledger/NAV: `openingNavCents`, `terminalNavCents`, `profitCents` come from `result.score`.

## Verdict

Fully functional by source trace. Not executed in this audit (no runtime probe authorized).
